const GRAPH = "https://graph.threads.net/v1.0";

export interface ThreadsPost {
  id: string;
  text?: string;
  username?: string;
  permalink?: string;
  timestamp?: string;
}

function token(): string | undefined {
  return process.env["THREADS_ACCESS_TOKEN"];
}

export function hasToken(): boolean {
  return Boolean(token());
}

async function graphGet(path: string, params: Record<string, string>): Promise<unknown> {
  const url = new URL(`${GRAPH}${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set("access_token", token() ?? "");
  const res = await fetch(url);
  const body = (await res.json()) as { error?: { message?: string } };
  if (!res.ok) {
    throw new Error(body?.error?.message ?? `Threads API error (${res.status})`);
  }
  return body;
}

async function graphPost(path: string, params: Record<string, string>): Promise<unknown> {
  const url = new URL(`${GRAPH}${path}`);
  const form = new URLSearchParams({ ...params, access_token: token() ?? "" });
  const res = await fetch(url, { method: "POST", body: form });
  const body = (await res.json()) as { error?: { message?: string } };
  if (!res.ok) {
    throw new Error(body?.error?.message ?? `Threads API error (${res.status})`);
  }
  return body;
}

export async function getMe(): Promise<{ id: string; username?: string }> {
  return (await graphGet("/me", { fields: "id,username" })) as {
    id: string;
    username?: string;
  };
}

export async function keywordSearch(keyword: string): Promise<ThreadsPost[]> {
  const body = (await graphGet("/keyword_search", {
    q: keyword,
    search_type: "RECENT",
    fields: "id,text,username,permalink,timestamp",
  })) as { data?: ThreadsPost[] };
  return body.data ?? [];
}

/** Publish a text reply to a Threads post. Returns the published media id. */
export async function publishReply(replyToId: string, text: string): Promise<string> {
  const creation = (await graphPost("/me/threads", {
    media_type: "TEXT",
    text,
    reply_to_id: replyToId,
  })) as { id: string };
  const published = (await graphPost("/me/threads_publish", {
    creation_id: creation.id,
  })) as { id: string };
  return published.id;
}
