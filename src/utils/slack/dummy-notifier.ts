// initialise slack client
import { SlackNotifier } from "./domain";
import slackFactory from "./index";
import { getConfig } from "../../config";

const configs = getConfig();
const dummyDevAlert: SlackNotifier = slackFactory({
  token: configs?.slack?.token,
  url:
    "https://hooks.slack.com/services/",
  channelId: configs?.slack?.devAlertChannelId,
});

const dummyOpsAlert: SlackNotifier = slackFactory({
  token: configs?.slack?.token,
  url:
    "https://hooks.slack.com/services/",
  channelId: configs?.slack?.opsAlertChannelId,
});

export default {
  devAlert: dummyDevAlert,
  opsAlert: dummyOpsAlert,
};
