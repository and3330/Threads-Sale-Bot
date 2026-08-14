import { and, eq, gt } from "drizzle-orm";
import {
  db,
  activityEventsTable,
  candidatePostsTable,
  patrolRunsTable,
  type PatrolRunRow,
} from "@workspace/db";
import { logger } from "./logger";
import { draftReply, judgePost } from "./ai";
import { hasToken, keywordSearch, publishReply } from "./threadsClient";
import { getOrCreateSettings } from "./botSettings";

export async function logActivity(type: string, message: string): Promise<void> {
  await db.insert(activityEventsTable).values({ type, message });
}

const MAX_JUDGED_PER_RUN = 15;

export async function runPatrolCycle(): Promise<PatrolRunRow> {
  const settings = await getOrCreateSettings();
  if (settings.keywords.length === 0) {
    throw new Error("尚未設定關鍵字,請先到設定頁新增巡邏關鍵字");
  }
  if (!hasToken()) {
    throw new Error("尚未設定 Threads API token(THREADS_ACCESS_TOKEN)");
  }

  const [run] = await db
    .insert(patrolRunsTable)
    .values({ status: "running", keywords: settings.keywords })
    .returning();
  if (!run) throw new Error("Failed to create patrol run");

  const logs: string[] = [];
  let found = 0;
  let judged = 0;
  let drafted = 0;
  let published = 0;

  try {
    const minPostedAt = new Date(Date.now() - settings.maxPostAgeDays * 24 * 3600 * 1000);
    const cooldownSince = new Date(
      Date.now() - settings.replyCooldownDays * 24 * 3600 * 1000,
    );
    const newIds: number[] = [];

    for (const keyword of settings.keywords) {
      try {
        const posts = await keywordSearch(keyword);
        logs.push(`關鍵字「${keyword}」搜尋到 ${posts.length} 則貼文`);
        for (const post of posts) {
          if (!post.id || !post.text || !post.username) continue;
          const postedAt = post.timestamp ? new Date(post.timestamp) : null;
          if (postedAt && postedAt < minPostedAt) continue;

          // Skip if already known
          const [existing] = await db
            .select({ id: candidatePostsTable.id })
            .from(candidatePostsTable)
            .where(eq(candidatePostsTable.threadsPostId, post.id));
          if (existing) continue;

          // Cooldown: skip authors we replied to recently
          if (settings.replyCooldownDays > 0) {
            const [recent] = await db
              .select({ id: candidatePostsTable.id })
              .from(candidatePostsTable)
              .where(
                and(
                  eq(candidatePostsTable.username, post.username),
                  eq(candidatePostsTable.status, "published"),
                  gt(candidatePostsTable.updatedAt, cooldownSince),
                ),
              );
            if (recent) {
              logs.push(`跳過 @${post.username}(冷卻期內已回覆過)`);
              continue;
            }
          }

          const [inserted] = await db
            .insert(candidatePostsTable)
            .values({
              threadsPostId: post.id,
              username: post.username,
              text: post.text,
              permalink: post.permalink ?? null,
              keyword,
              postedAt,
              status: "found",
            })
            .onConflictDoNothing()
            .returning({ id: candidatePostsTable.id });
          if (inserted) {
            found++;
            newIds.push(inserted.id);
          }
        }
      } catch (err) {
        logs.push(`關鍵字「${keyword}」搜尋失敗:${(err as Error).message}`);
      }
    }

    // Judge + draft
    for (const id of newIds.slice(0, MAX_JUDGED_PER_RUN)) {
      const [post] = await db
        .select()
        .from(candidatePostsTable)
        .where(eq(candidatePostsTable.id, id));
      if (!post) continue;
      try {
        const result = await judgePost(post.text, post.username, settings.needDescription);
        judged++;
        if (result.score < settings.threshold) {
          await db
            .update(candidatePostsTable)
            .set({ score: result.score, judgeReason: result.reason, status: "skipped" })
            .where(eq(candidatePostsTable.id, id));
          continue;
        }
        const draft = await draftReply(post.text, post.username, settings.persona);
        drafted++;
        await logActivity(
          "drafted",
          `為 @${post.username} 的貼文產生回覆草稿(${result.score} 分)`,
        );

        if (settings.autoPublish) {
          try {
            const replyId = await publishReply(post.threadsPostId, draft);
            published++;
            await db
              .update(candidatePostsTable)
              .set({
                score: result.score,
                judgeReason: result.reason,
                draftText: draft,
                status: "published",
                publishedReplyId: replyId,
              })
              .where(eq(candidatePostsTable.id, id));
            await logActivity("published", `已自動發布回覆給 @${post.username}`);
            continue;
          } catch (err) {
            logs.push(`自動發布給 @${post.username} 失敗:${(err as Error).message}`);
          }
        }

        await db
          .update(candidatePostsTable)
          .set({
            score: result.score,
            judgeReason: result.reason,
            draftText: draft,
            status: "drafted",
          })
          .where(eq(candidatePostsTable.id, id));
      } catch (err) {
        logs.push(`處理貼文 #${id} 失敗:${(err as Error).message}`);
        logger.error({ err, postId: id }, "Failed to judge/draft post");
      }
    }

    const [finished] = await db
      .update(patrolRunsTable)
      .set({
        status: "completed",
        finishedAt: new Date(),
        found,
        judged,
        drafted,
        published,
        log: logs.join("\n"),
      })
      .where(eq(patrolRunsTable.id, run.id))
      .returning();
    await logActivity(
      "patrol",
      `巡邏完成:找到 ${found} 則新貼文,評分 ${judged} 則,產生 ${drafted} 則草稿`,
    );
    if (!finished) throw new Error("Failed to finalize patrol run");
    return finished;
  } catch (err) {
    logs.push(`巡邏失敗:${(err as Error).message}`);
    const [failed] = await db
      .update(patrolRunsTable)
      .set({ status: "failed", finishedAt: new Date(), found, judged, drafted, published, log: logs.join("\n") })
      .where(eq(patrolRunsTable.id, run.id))
      .returning();
    if (failed) return failed;
    throw err;
  }
}
