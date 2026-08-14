import { Router, type IRouter } from "express";
import { count, desc, eq, sql } from "drizzle-orm";
import { db, activityEventsTable, candidatePostsTable, patrolRunsTable } from "@workspace/db";
import {
  GetDashboardStatsResponse,
  GetRecentActivityQueryParams,
  GetRecentActivityResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/stats", async (_req, res): Promise<void> => {
  const [pending] = await db
    .select({ value: count() })
    .from(candidatePostsTable)
    .where(eq(candidatePostsTable.status, "drafted"));
  const [publishedRow] = await db
    .select({ value: count() })
    .from(candidatePostsTable)
    .where(eq(candidatePostsTable.status, "published"));
  const [total] = await db.select({ value: count() }).from(candidatePostsTable);
  const [rejected] = await db
    .select({ value: count() })
    .from(candidatePostsTable)
    .where(eq(candidatePostsTable.status, "rejected"));
  const [lastRun] = await db
    .select({ startedAt: patrolRunsTable.startedAt })
    .from(patrolRunsTable)
    .orderBy(desc(patrolRunsTable.startedAt))
    .limit(1);
  const breakdown = await db
    .select({
      keyword: candidatePostsTable.keyword,
      count: sql<number>`count(*)::int`,
    })
    .from(candidatePostsTable)
    .groupBy(candidatePostsTable.keyword)
    .orderBy(desc(sql`count(*)`));

  res.json(
    GetDashboardStatsResponse.parse({
      pendingReview: pending?.value ?? 0,
      publishedTotal: publishedRow?.value ?? 0,
      candidatesTotal: total?.value ?? 0,
      rejectedTotal: rejected?.value ?? 0,
      lastPatrolAt: lastRun ? lastRun.startedAt.toISOString() : null,
      keywordBreakdown: breakdown,
    }),
  );
});

router.get("/dashboard/activity", async (req, res): Promise<void> => {
  const query = GetRecentActivityQueryParams.safeParse(req.query);
  const limit = query.success ? query.data.limit : 20;
  const events = await db
    .select()
    .from(activityEventsTable)
    .orderBy(desc(activityEventsTable.createdAt))
    .limit(limit);
  res.json(
    GetRecentActivityResponse.parse(
      events.map((e) => ({
        id: e.id,
        type: e.type,
        message: e.message,
        createdAt: e.createdAt.toISOString(),
      })),
    ),
  );
});

export default router;
