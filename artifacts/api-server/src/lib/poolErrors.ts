import type { Logger } from "pino";

export interface PoolErrorSource {
  on(event: "error", listener: () => void): unknown;
}

const initializedPools = new WeakSet<PoolErrorSource>();

/** The pool owns client disposal; the API owns sanitized background logging. */
export function initializePoolErrorHandling(
  pool: PoolErrorSource,
  logger: Pick<Logger, "error">,
): void {
  if (initializedPools.has(pool)) return;
  pool.on("error", () => {
    // Do not inspect/serialize the error or client: both may contain credentials,
    // connection strings, SQL, parameters or application data.
    logger.error(
      { event: "postgres_pool_idle_error" },
      "Background database connection failed",
    );
  });
  initializedPools.add(pool);
}
