import express, { type Express } from "express";
import { pool } from "@workspace/db";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import { authMiddleware } from "./middlewares/authMiddleware";
import router from "./routes";
import { logger } from "./lib/logger";
import {
  initializePoolErrorHandling,
  type PoolErrorSource,
} from "./lib/poolErrors";

export function createApiApp({
  databasePool = pool,
  applicationLogger = logger,
}: {
  databasePool?: PoolErrorSource;
  applicationLogger?: typeof logger;
} = {}): Express {
  // Initialization precedes middleware/requests and index.ts's cleanup startup.
  initializePoolErrorHandling(databasePool, applicationLogger);
  const app: Express = express();

  app.use(
    pinoHttp({
      logger: applicationLogger,
      serializers: {
        req(req) {
          return {
            id: req.id,
            method: req.method,
            url: req.url
              ?.split("?")[0]
              .replace(/(\/skills\/shared\/)[^/]+(?=\/|$)/g, "$1[redacted]"),
          };
        },
        res(res) {
          return {
            statusCode: res.statusCode,
          };
        },
      },
    }),
  );
  app.use(cookieParser());
  app.use(express.json({ limit: "5mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(authMiddleware);

  app.use("/api", router);
  return app;
}

const app = createApiApp();
export default app;
