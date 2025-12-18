import { Router } from "express";
import { Controllers } from "../controllers";

export default function (controllers: Controllers) {
  const router = Router();

  // v1 - score payments and payouts
  //disabling the v1 endpoints
  // router.post("/v1/score-payment", controllers.scoreV1.scorePayment);
  // router.post("/v1/score-payout", controllers.scoreV1.scorePayout);

  // v2 - score payments and payouts
  router.post("/v2/score-payment", controllers.scoreV2.scorePayment);
  router.post("/v2/score-payout", controllers.scoreV2.scorePayout);

  return router;
}
