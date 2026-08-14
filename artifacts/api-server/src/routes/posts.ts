import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import { db, candidatePostsTable } from "@workspace/db";
import {
  ApprovePostResponse,
  GetPostResponse,
  ListPostsQueryParams,
  ListPostsResponse,
  RegenerateDraftResponse,
  RejectPostResponse,
  UpdateDraftBody,
  UpdateDraftResponse,
} from "@workspace/api-zod";
import { draftReply } from "../lib/ai";
import { publishReply } from "../lib/threadsClient";
import { getOrCreateSettings } from "../lib/botSettings";
import { logActivity } from "../lib/patrol";
import { serializePost } from "../lib/serialize";

const router: IRouter = Router();

function parseId(raw: string | string[] | undefined): number | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = parseInt(value ?? "", 10);
  return Number.isNaN(id) ? null : id;
}

async function findPost(id: number) {
  const [post] = await db
    .select()
    .from(candidatePostsTable)
    .where(eq(candidatePostsTable.id, id));
  return post;
}

router.get("/posts", async (req, res): Promise<void> => {
  const query = ListPostsQueryParams.safeParse(req.query);
  const limit = query.success ? query.data.limit : 50;
  const status = query.success ? query.data.status : undefined;
  const rows = await db
    .select()
    .from(candidatePostsTable)
    .where(status ? eq(candidatePostsTable.status, status) : undefined)
    .orderBy(desc(candidatePostsTable.createdAt))
    .limit(limit);
  res.json(ListPostsResponse.parse(rows.map(serializePost)));
});

router.get("/posts/:id", async (req, res): Promise<void> => {
  const id = parseId(req.params["id"]);
  if (id == null) {
    res.status(404).json({ error: "找不到貼文" });
    return;
  }
  const post = await findPost(id);
  if (!post) {
    res.status(404).json({ error: "找不到貼文" });
    return;
  }
  res.json(GetPostResponse.parse(serializePost(post)));
});

router.patch("/posts/:id/draft", async (req, res): Promise<void> => {
  const id = parseId(req.params["id"]);
  if (id == null) {
    res.status(404).json({ error: "找不到貼文" });
    return;
  }
  const parsed = UpdateDraftBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [updated] = await db
    .update(candidatePostsTable)
    .set({ draftText: parsed.data.draftText, status: "drafted" })
    .where(eq(candidatePostsTable.id, id))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "找不到貼文" });
    return;
  }
  res.json(UpdateDraftResponse.parse(serializePost(updated)));
});

router.post("/posts/:id/regenerate", async (req, res): Promise<void> => {
  const id = parseId(req.params["id"]);
  if (id == null) {
    res.status(404).json({ error: "找不到貼文" });
    return;
  }
  const post = await findPost(id);
  if (!post) {
    res.status(404).json({ error: "找不到貼文" });
    return;
  }
  const settings = await getOrCreateSettings();
  const draft = await draftReply(post.text, post.username, settings.persona);
  const [updated] = await db
    .update(candidatePostsTable)
    .set({ draftText: draft, status: "drafted" })
    .where(eq(candidatePostsTable.id, id))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "找不到貼文" });
    return;
  }
  await logActivity("drafted", `重新產生給 @${post.username} 的回覆草稿`);
  res.json(RegenerateDraftResponse.parse(serializePost(updated)));
});

router.post("/posts/:id/approve", async (req, res): Promise<void> => {
  const id = parseId(req.params["id"]);
  if (id == null) {
    res.status(404).json({ error: "找不到貼文" });
    return;
  }
  const post = await findPost(id);
  if (!post) {
    res.status(404).json({ error: "找不到貼文" });
    return;
  }
  if (!post.draftText) {
    res.status(400).json({ error: "這則貼文還沒有回覆草稿" });
    return;
  }
  try {
    const replyId = await publishReply(post.threadsPostId, post.draftText);
    const [updated] = await db
      .update(candidatePostsTable)
      .set({ status: "published", publishedReplyId: replyId })
      .where(eq(candidatePostsTable.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: "找不到貼文" });
      return;
    }
    await logActivity("published", `已發布回覆給 @${post.username}`);
    res.json(ApprovePostResponse.parse(serializePost(updated)));
  } catch (err) {
    req.log.warn({ err, postId: id }, "Publish reply failed");
    res.status(400).json({ error: `發布失敗:${(err as Error).message}` });
  }
});

router.post("/posts/:id/reject", async (req, res): Promise<void> => {
  const id = parseId(req.params["id"]);
  if (id == null) {
    res.status(404).json({ error: "找不到貼文" });
    return;
  }
  const [updated] = await db
    .update(candidatePostsTable)
    .set({ status: "rejected" })
    .where(eq(candidatePostsTable.id, id))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "找不到貼文" });
    return;
  }
  await logActivity("rejected", `已拒絕給 @${updated.username} 的回覆草稿`);
  res.json(RejectPostResponse.parse(serializePost(updated)));
});

export default router;
