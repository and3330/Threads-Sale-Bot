import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const candidatePostsTable = pgTable("candidate_posts", {
  id: serial("id").primaryKey(),
  threadsPostId: text("threads_post_id").notNull().unique(),
  username: text("username").notNull(),
  text: text("text").notNull(),
  permalink: text("permalink"),
  keyword: text("keyword").notNull(),
  postedAt: timestamp("posted_at", { withTimezone: true }),
  score: integer("score"),
  judgeReason: text("judge_reason"),
  draftText: text("draft_text"),
  status: text("status").notNull().default("found"),
  publishedReplyId: text("published_reply_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const insertCandidatePostSchema = createInsertSchema(candidatePostsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertCandidatePost = z.infer<typeof insertCandidatePostSchema>;
export type CandidatePostRow = typeof candidatePostsTable.$inferSelect;
