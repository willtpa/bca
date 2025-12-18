import { Request, Response } from "express";

import { BaseController } from "../../controllers/base";
import { Services } from "../../services";
import { ScoreV1Service } from "../services/score";

export class ScoreV1Controller extends BaseController {
  #ScoreService: ScoreV1Service;

  constructor(services: Services) {
    super(services);
    this.#ScoreService = services.scoreV1Service;

    this.scorePayment = this.scorePayment.bind(this);
    this.scorePayout = this.scorePayout.bind(this);
  }

  /**
   * call scoreSrvc.scorePayment();
   * req.body:
   *   merchant
   *   pmt_ref_num
   *   sending_wallet_address -> in this case, is payer's wallet
   *   pmt_base_amount -> transaction's base amount 
   *
   * returns {
   *   scoreDetails: {
   *     elliptic: {
   *       scoringData, {@link addressScoringParams} --> screening result of the elliptic
   *       scoringStatistics, --> {@link scxStats} --> screening statistics
   *       scoringStatus, --> returns the boolean value of good or bad
   *       scoringType: 'wallet', --> by default as its wallet screening
   *     }
   *   }
   * }
   */
  async scorePayment(req: Request, res: Response): Promise<Response> {
    const {
      merchant_name: merchantName,
      pmt_ref_num: paymentReferenceNumber,
      sending_wallet_address: sendingWalletAddress,
      pmt_base_amount: paymentBaseAmount,
    } = req.body;

    const result = await this.#ScoreService.scorePayment({
      paymentBaseAmount,
      merchantName,
      sendingWalletAddress,
      paymentReferenceNumber,
    });

    return res.status(200).json(result);
  }

  /**
   * call scoreSrvc.scorePayout();
   * req.body: {
   *   asset;
   *   merchant;
   *   receiving_wallet_address;
   *   pyt_ref_num;
   *   pyt_base_amount;
   * }
   *
   * gets the whole address-screening results and assess the transaction risk
   * returns {
   *   scoreDetails: {
   *     elliptic: {
   *       scoringData, {@link addressScoringParams} --> screening result of the elliptic
   *       scoringStatistics, --> {@link scxStats} --> screening statistics
   *       scoringStatus, --> returns the boolean value of good or bad
   *       scoringType: 'wallet', --> by default as its wallet screening
   *     }
   *   }
   * }
   */
  async scorePayout(req: Request, res: Response): Promise<Response> {
    const {
      merchant_name: merchantName,
      receiving_wallet_address: receivingWalletAddress,
      pyt_ref_num: payoutReferenceNumber,
      pyt_base_amount: payoutBaseAmount,
    } = req.body;

    const result = await this.#ScoreService.scorePayout({
      merchantName,
      receivingWalletAddress,
      payoutReferenceNumber,
      payoutBaseAmount,
    });
    return res.status(200).json(result);
  }
}
