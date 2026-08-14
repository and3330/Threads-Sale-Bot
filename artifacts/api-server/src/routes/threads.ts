import { Router, type IRouter } from "express";
import { GetThreadsStatusResponse } from "@workspace/api-zod";
import { getMe, hasToken } from "../lib/threadsClient";

const router: IRouter = Router();

router.get("/threads/status", async (req, res): Promise<void> => {
  if (!hasToken()) {
    res.json(
      GetThreadsStatusResponse.parse({
        connected: false,
        username: null,
        message: "尚未設定 Threads API token",
      }),
    );
    return;
  }
  try {
    const me = await getMe();
    res.json(
      GetThreadsStatusResponse.parse({
        connected: true,
        username: me.username ?? null,
        message: null,
      }),
    );
  } catch (err) {
    req.log.warn({ err }, "Threads token check failed");
    res.json(
      GetThreadsStatusResponse.parse({
        connected: false,
        username: null,
        message: `Token 無效或已過期:${(err as Error).message}`,
      }),
    );
  }
});

export default router;
