import { AsyncLocalStorage } from "async_hooks";

type ReqContextKey = "reqId";
export const requestContext = new AsyncLocalStorage<
  Map<ReqContextKey, string>
  >();

type WorkerContextkey = "workerId";
export const workerContext = new AsyncLocalStorage<
  Map<WorkerContextkey, string>
  >();
