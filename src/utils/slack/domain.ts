export type NotifierWithLevel = (
  text: unknown,
  context: { hostname: string; pid: number; processName: string },
  level: { color: string; emoji: string; levelName: LevelName },
  providerOptions?: any
) => Promise<void>;

export interface NotifierOptions {
  token: string;
  channelId?: string;
  url?: string;
}

export type Notifier = (
  msg: unknown,
  options?: NotifierOptions
) => Promise<void>;

export enum LevelName {
  INFO = "INFO",
  WARN = "WARN",
  ERROR = "ERROR",
  FATAL = "FATAL",
}

export const levels = {
  info: {
    color: "#7395b3",
    emoji: "\u{2139}",
    levelName: LevelName.INFO,
  },
  warn: {
    color: "#ffc802",
    emoji: "\u{26A0}",
    levelName: LevelName.WARN,
  },
  error: {
    color: "#d42803",
    emoji: "\u{1F6D1}",
    levelName: LevelName.ERROR,
  },
  fatal: {
    color: "#ff9c43",
    emoji: "\u{1F525}",
    levelName: LevelName.FATAL,
  },
};

export enum LogLevel {
  TRACE = "trace",
  DEBUG = "debug",
  INFO = "info",
  WARN = "warn",
  ERROR = "error",
  FATAL = "fatal",
}

export type SlackNotifier = Record<LogLevel, Notifier>;
