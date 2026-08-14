import { Router, type IRouter } from "express";
import { desc } from "drizzle-orm";
import { db, patrolRunsTable } from "@workspace/db";
import {
  ListPatrolRunsQueryParams,
  ListPatrolRunsResponse,
  RunPatrolResponse,
} from "@workspace/api-zod";
import { runPatrolCycle } from "../lib/patrol";
import { serializeRun } from "../lib/serialize";

const router: IRouter = Router();

router.post("/patrol/run", async (req, res): Promise<void> => {
  try {
    const run = await runPatrolCycle();
    res.json(RunPatrolResponse.parse(serializeRun(run)));
  } catch (err) {
    req.log.warn({ err }, "Patrol failed to run");
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/patrol/runs", async (req, res): Promise<void> => {
  const query = ListPatrolRunsQueryParams.safeParse(req.query);
  const limit = query.success ? query.data.limit : 20;
  const runs = await db
    .select()
    .from(patrolRunsTable)
    .orderBy(desc(patrolRunsTable.startedAt))
    .limit(limit);
  res.json(ListPatrolRunsResponse.parse(runs.map(serializeRun)));
});

export default router;
