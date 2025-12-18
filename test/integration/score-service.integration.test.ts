import { expect } from 'chai';
import * as sinon from 'sinon';

import { ScoreV2Service } from '../../src/v2/services/score';
import { getLogger } from '../../src/utils/logger';
import { EllipticProviderV2 } from '../../src/v2/utils/elliptic';
import dummySlackInstance from '../../src/utils/slack/dummy-notifier';
import { TransactionType } from '../../src/types/services/score';
import { AddressScoringResultWithEntity } from '../../src/v2/services/score';

import {
  ellipticScreeningResult,
  genEllipticScreeningResult,
} from '../data/elliptic';
import { randomCryptoAddress } from '../utils';

let sandbox: sinon.SinonSandbox;

describe('Integration Test: Score service', () => {
  let scoreService: ScoreV2Service;
  let ellipticProviderIns: EllipticProviderV2;

  before(async function () {
    sandbox = sinon.createSandbox();
    const logger = getLogger(global.configs);
    ellipticProviderIns = new EllipticProviderV2(
      global.configs,
      logger,
      dummySlackInstance
    );
    scoreService = new ScoreV2Service(
      global.dbModels,
      logger,
      global.testSequelize,
      global.configs,
      dummySlackInstance,
      { elliptic: ellipticProviderIns },
      global.walletRepo
    );
  });

  afterEach(() => {
    sandbox.restore();
  });

  describe('#scoreTransaction', () => {
    const reliableExchanges = [
      'Binance',
      'Coinbase',
      'Kraken',
      'OKX',
      'Crypto.com',
      'Bybit',
      'Bitstamp',
      'Gate.io',
      'Bitget',
      'Bitfinex',
      'MEXC',
      'Upbit',
      'Bithumb',
      'Kucoin',
      'WhiteBIT',
      'BingX',
      'HTX (formerly Huobi)',
      'Stake Casino',
    ];
    reliableExchanges.forEach((exchange) => {
      describe(`Reliable exchange: ${exchange}`, () => {
        it(`should store the screening result if wallet address is from a reliable exchange: ${exchange}`, async () => {
          const ellipticScreeningResult = genEllipticScreeningResult(
            'Exchange',
            exchange
          );
          sandbox
            .stub(ellipticProviderIns, 'screenSingleSubject')
            .resolves(ellipticScreeningResult);

          const cryptoAddress = randomCryptoAddress();
          const walletBefore = await global.walletRepo.getWallet(cryptoAddress);
          expect(walletBefore).to.be.null; // -> Wallet should not exist before

          await scoreService.scoreTransaction({
            address: cryptoAddress,
            reference: '1234567890',
            merchantName: 'Test Merchant',
            baseAmount: 100,
            transactionType: TransactionType.PAYMENT,
          });

          const wallet = await global.walletRepo.getWallet(cryptoAddress);
          expect(wallet).to.not.be.null;
          expect(wallet?.entity).to.be.equal(exchange);
          expect(wallet?.address).to.be.equal(cryptoAddress);
          expect(wallet?.whitelisted).to.be.true;

          const screening = wallet?.screenings?.[0];
          expect(screening).to.not.be.undefined;
          expect(screening?.value).to.deep.equal(ellipticScreeningResult);
        });

        it('should return the cached screening result if the wallet address has been screened before', async () => {
          const ellipticScreeningResult = genEllipticScreeningResult(
            'Exchange',
            exchange
          );
          const screeningId = ellipticScreeningResult.id;
          const spyScreeningBefore = sandbox
            .stub(ellipticProviderIns, 'screenSingleSubject')
            .resolves(ellipticScreeningResult);

          const cryptoAddress = randomCryptoAddress();

          await scoreService.scoreTransaction({
            address: cryptoAddress,
            reference: '1234567890',
            merchantName: 'Test Merchant',
            baseAmount: 100,
            transactionType: TransactionType.PAYMENT,
          });

          const wallet = await global.walletRepo.getWallet(cryptoAddress);
          const screening = wallet?.screenings?.[0];
          expect(screening).to.not.be.undefined;
          expect(screening?.value).to.deep.equal(ellipticScreeningResult);
          const firstCallCount = spyScreeningBefore.callCount;
          expect(spyScreeningBefore.callCount).to.equal(1);

          // Perform another screening
          sandbox.restore();
          const spyScreeningLater = sandbox.spy(
            ellipticProviderIns,
            'screenSingleSubject'
          );
          await scoreService.scoreTransaction({
            address: cryptoAddress,
            reference: '1234567890',
            merchantName: 'Test Merchant',
            baseAmount: 100,
            transactionType: TransactionType.PAYMENT,
          });

          // Should have the same screening result in database
          const laterWallet = await global.walletRepo.getWallet(cryptoAddress);
          const laterScreening = laterWallet?.screenings?.[0];
          const rawScreening = laterScreening?.value as AddressScoringResultWithEntity;
          expect(rawScreening).to.deep.equal(ellipticScreeningResult);
          expect(rawScreening.id).to.equal(screeningId);

          expect(spyScreeningLater.callCount).to.equal(0); // -> Shoud make 0 call to this method
          const totalCount = spyScreeningLater.callCount + firstCallCount;
          expect(totalCount).to.equal(1);
        });
      });
    });

    it('should not store the screening reuslt if wallet address is from Unknow category', async () => {
      const ellipticScreeningResult = genEllipticScreeningResult(
        'Unknown',
        'Something'
      );
      const spyScreening = sandbox
        .stub(ellipticProviderIns, 'screenSingleSubject')
        .resolves(ellipticScreeningResult);

      const cryptoAddress = randomCryptoAddress();

      await scoreService.scoreTransaction({
        address: cryptoAddress,
        reference: '1234567890',
        merchantName: 'Test Merchant',
        baseAmount: 100,
        transactionType: TransactionType.PAYMENT,
      });

      const wallet = await global.walletRepo.getWallet(cryptoAddress);
      expect(wallet).to.be.null;

      expect(spyScreening.callCount).to.equal(1);
    });

    const notReliableExchanges = ['Exchange1', 'Exchange2', 'Unknown'];
    notReliableExchanges.forEach((exchange) => {
      it(`should not store the screening reuslt if wallet address is from ureliable exchange: ${exchange}`, async () => {
        const ellipticScreeningResult = genEllipticScreeningResult(
          'Exchange',
          exchange
        );
        const spyScreening = sandbox
          .stub(ellipticProviderIns, 'screenSingleSubject')
          .resolves(ellipticScreeningResult);

        const cryptoAddress = randomCryptoAddress();

        await scoreService.scoreTransaction({
          address: cryptoAddress,
          reference: '1234567890',
          merchantName: 'Test Merchant',
          baseAmount: 100,
          transactionType: TransactionType.PAYMENT,
        });

        const wallet = await global.walletRepo.getWallet(cryptoAddress);
        expect(wallet).to.be.null;
        expect(spyScreening.callCount).to.equal(1);
      });
    });
  });
});
