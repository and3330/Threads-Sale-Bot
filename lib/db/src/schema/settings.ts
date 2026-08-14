import { pgTable, serial, text, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const settingsTable = pgTable("settings", {
  id: serial("id").primaryKey(),
  keywords: text("keywords").array().notNull().default([]),
  persona: text("persona").notNull().default(""),
  needDescription: text("need_description").notNull().default(""),
  threshold: integer("threshold").notNull().default(3),
  maxPostAgeDays: integer("max_post_age_days").notNull().default(7),
  replyCooldownDays: integer("reply_cooldown_days").notNull().default(14),
  autoPublish: boolean("auto_publish").notNull().default(false),
});

export const insertSettingsSchema = createInsertSchema(settingsTable).omit({ id: true });
export type InsertSettings = z.infer<typeof insertSettingsSchema>;
export type SettingsRow = typeof settingsTable.$inferSelect;
