export const SECOND_IN_MS = 1000;

export const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms, undefined));
