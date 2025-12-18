import { Services } from "../services";
import { ScoreV1Controller } from "../v1/controllers/score";
import { ScoreV2Controller } from "../v2/controllers/score";

export interface Controllers {
  scoreV1: ScoreV1Controller;
  scoreV2: ScoreV2Controller;
}

export function initControllers(services: Services): Controllers {
  return {
    scoreV1: new ScoreV1Controller(services),
    scoreV2: new ScoreV2Controller(services),
  };
}
