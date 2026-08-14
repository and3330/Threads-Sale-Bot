import { db, settingsTable, type SettingsRow } from "@workspace/db";

export async function getOrCreateSettings(): Promise<SettingsRow> {
  const [existing] = await db.select().from(settingsTable).limit(1);
  if (existing) return existing;
  const [created] = await db
    .insert(settingsTable)
    .values({
      keywords: [],
      persona:
        "一個熱心又愛講幹話的海巡機器人,喜歡在留言區跟大家互動,回覆內容有趣、有觀點、偶爾自嘲自己是機器人。",
      needDescription: "貼文有明確的問題、抱怨或討論話題,適合留言互動、能自然接話的內容。",
    })
    .returning();
  if (!created) throw new Error("Failed to create settings");
  return created;
}
