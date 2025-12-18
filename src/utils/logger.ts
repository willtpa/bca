import pino from "pino";
import { requestContext } from "./execution-context";
import { Config } from "../config";

export const getLogger = (config: Config) =>
  pino({
    ...config?.pino,
    timestamp: pino.stdTimeFunctions.isoTime,
    mixin() {
      const context = requestContext.getStore();
      return context
        ? {
            reqId: context.get("reqId"),
          }
        : {};
    },
  });
