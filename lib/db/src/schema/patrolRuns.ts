import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const patrolRunsTable = pgTable("patrol_runs", {
  id: serial("id").primaryKey(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  status: text("status").notNull().default("running"),
  keywords: text("keywords").array().notNull().default([]),
  found: integer("found").notNull().default(0),
  judged: integer("judged").notNull().default(0),
  drafted: integer("drafted").notNull().default(0),
  published: integer("published").notNull().default(0),
  log: text("log"),
});

export const insertPatrolRunSchema = createInsertSchema(patrolRunsTable).omit({ id: true });
export type InsertPatrolRun = z.infer<typeof insertPatrolRunSchema>;
export type PatrolRunRow = typeof patrolRunsTable.$inferSelect;
