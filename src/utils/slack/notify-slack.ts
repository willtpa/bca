import { KnownBlock } from "@slack/bolt";
import { WebClient } from "@slack/web-api";
import axios from "axios";

import { NotifierOptions, NotifierWithLevel } from "./domain";

let slackClient: null | WebClient = null;

const getSlackClient = (token: string): null | WebClient => {
  if (slackClient === null && token) {
    slackClient = new WebClient(token);
  }

  return slackClient;
};

export const notifierSlack: NotifierWithLevel = async (
  text,
  { hostname, pid, processName },
  { color, emoji, levelName },
  options: NotifierOptions
): Promise<void> => {
  const { channelId, url, token } = options;

  if (!channelId && !url) {
    return;
  }

  const blocks: KnownBlock[] = [
    {
      text: {
        text: `${emoji} *${levelName}* ${processName}@${hostname} #${pid}`,
        type: "mrkdwn",
      },
      type: "section",
    },
    {
      text: {
        text: text as string,
        type: "mrkdwn",
      },
      type: "section",
    },
  ];

  const client = getSlackClient(token);

  if (channelId && client !== null) {
    await client.chat.postMessage({
      attachments: [
        {
          blocks,
          color,
          fallback: `${emoji} ${levelName} | ${text}`,
        },
      ],
      channel: channelId,
    });
    return;
  }

  if (url) {
    await axios({
      data: {
        attachments: [
          {
            blocks,
            color,
            fallback: `${emoji} ${levelName} | ${text}`,
          },
        ],
      },
      method: "POST",
      url,
    });
  }
};
