import { Router, type IRouter } from "express";
import healthRouter from "./health";
import settingsRouter from "./settings";
import threadsRouter from "./threads";
import patrolRouter from "./patrol";
import postsRouter from "./posts";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(settingsRouter);
router.use(threadsRouter);
router.use(patrolRouter);
router.use(postsRouter);
router.use(dashboardRouter);

export default router;
