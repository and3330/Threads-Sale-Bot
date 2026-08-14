import type { CandidatePostRow, PatrolRunRow, SettingsRow } from "@workspace/db";

export function serializePost(p: CandidatePostRow) {
  return {
    id: p.id,
    threadsPostId: p.threadsPostId,
    username: p.username,
    text: p.text,
    permalink: p.permalink,
    keyword: p.keyword,
    postedAt: p.postedAt ? p.postedAt.toISOString() : null,
    score: p.score,
    judgeReason: p.judgeReason,
    draftText: p.draftText,
    status: p.status,
    publishedReplyId: p.publishedReplyId,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export function serializeRun(r: PatrolRunRow) {
  return {
    id: r.id,
    startedAt: r.startedAt.toISOString(),
    finishedAt: r.finishedAt ? r.finishedAt.toISOString() : null,
    status: r.status,
    keywords: r.keywords,
    found: r.found,
    judged: r.judged,
    drafted: r.drafted,
    published: r.published,
    log: r.log,
  };
}

export function serializeSettings(s: SettingsRow) {
  return {
    keywords: s.keywords,
    persona: s.persona,
    needDescription: s.needDescription,
    threshold: s.threshold,
    maxPostAgeDays: s.maxPostAgeDays,
    replyCooldownDays: s.replyCooldownDays,
    autoPublish: s.autoPublish,
  };
}
