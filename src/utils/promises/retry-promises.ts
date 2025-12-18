import { getLogger } from "../logger";
import { getConfig } from "../../config";
import { sleep } from "./sleep";

/**
 * Recursive function to handle backoff exponential retries
 * Works best when func() and getInterval() are individually tested
 * @param attempt -> arg used by retryPromiseFunctionByInterval to record the number of attempts
 * @param func -> fn to be retried
 * @param getInterval -> fn to get the amount of time to sleep between retries, can use a custom specified error that is thrown by the func() method to control intervals
 */
export const retryPromiseFunctionByInterval = <T>({
  attempt = 0,
  func,
  getInterval,
}: {
  attempt?: number;
  func: () => Promise<T>;
  getInterval: (attempt: number, error: unknown) => number | false;
}): Promise<T> =>
  func().catch(
    async (error: unknown): Promise<T> => {
      const interval = getInterval(attempt, error);

      // if interval is not false, we proceed to sleep before calling func()
      if (interval !== false) {
        getLogger(getConfig()).debug(
          `Sleeping ${func.name} for ${interval} ms. Tried ${attempt} times`
        );
        await sleep(interval);

        return await retryPromiseFunctionByInterval({
          attempt: attempt + 1,
          func,
          getInterval,
        });
      }

      // interval === false
      // we give up and backoff
      getLogger(getConfig()).debug("Reached maximum number of attempts");
      // throwing the original error thrown by func() in the latest call
      throw error;
    }
  );
