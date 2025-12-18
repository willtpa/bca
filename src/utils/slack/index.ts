import { hostname as getHostname } from "os";

import { LevelName, levels, NotifierOptions, SlackNotifier } from "./domain";
import { notifierSlack } from "./notify-slack";

const details = {
  hostname: getHostname(),
  pid: process.pid,
  processName: "triplea-blockchain-analysis",
};

export const slackFactory = (opts: NotifierOptions): SlackNotifier => {
  return {
    debug: () => Promise.resolve(),
    error: (msg: unknown, options = opts) =>
      notifierSlack(msg, details, levels.error, options),
    fatal: (msg: unknown, options = opts) =>
      notifierSlack(msg, details, levels.fatal, options),
    info: (msg: unknown, options = opts) =>
      notifierSlack(msg, details, levels.info, options),
    trace: () => Promise.resolve(),
    warn: (msg: unknown, options = opts) =>
      notifierSlack(msg, details, levels.warn, options),
  };
};

export default slackFactory;
export { LevelName, levels, NotifierOptions, SlackNotifier };
