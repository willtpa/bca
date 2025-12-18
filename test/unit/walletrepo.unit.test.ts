import sinon from "sinon";
import { expect } from "chai";
import { ellipticScreeningResult } from "../data/elliptic";
import { randomCryptoAddress } from "../utils";

describe("Unit Test: Wallet repository", () => {
  const testAddress = "0x123";

  it("should able to save new wallet address", async function () {
    const entity = "Binance";
    const whitelisted = true;

    await global.walletRepo.saveWallet(testAddress, entity, whitelisted);
    const wallet = await global.walletRepo.getWallet(testAddress);

    expect(wallet).to.not.be.undefined;
    expect(wallet?.entity).to.equal("Binance");
    expect(wallet?.whitelisted).to.equal(true);
  });

  it("should able to store the wallet address screening result", async function () {
    const wallet = await global.walletRepo.getWallet(testAddress);
    expect(wallet).to.not.be.undefined;
    const res = await global.walletRepo.saveScreening(
      wallet?.id || 0,
      ellipticScreeningResult
    );

    expect(res).to.not.be.undefined;
    expect(res.wallet_id).to.be.equal(wallet?.id);
    expect(res.value).to.deep.equal(ellipticScreeningResult);
  });

  it("should include screening result when querying wallet", async function () {
    const wallet = await global.walletRepo.getWallet(testAddress);
    expect(wallet).to.not.be.undefined;
    expect(wallet?.screenings).to.not.be.undefined;
    expect(wallet?.screenings?.length).to.be.greaterThan(0);
  });

  it("should able to get the screening result of a wallet", async function () {
    const screening = await global.walletRepo.getScreening(testAddress);
    expect(screening).to.not.be.undefined;
    expect(screening).not.to.be.null;
    expect(screening?.value).to.deep.equal(ellipticScreeningResult);
  });

  describe("#getWalletsCreatedPastWeek", () => {
    let clock: sinon.SinonFakeTimers;

    beforeEach(async () => {
      clock = sinon.useFakeTimers();
    });

    afterEach(() => {
      clock.restore();
    });

    it("should not return wallets created older than past 7 days", async () => {
      // Create a new wallet that is older than 7 days
      const cryptoAddress = randomCryptoAddress();
      const createdWallet = await global.walletRepo.saveWallet(
        cryptoAddress,
        "test_entity",
        true
      );

      // Move time forward by 8 days
      clock.setSystemTime(new Date(Date.now() + 8 * 24 * 60 * 60 * 1000));

      // Query wallets created in the past 7 days
      const wallets = await global.walletRepo.getWalletsCreatedPastWeek();
      const returnedCryptoAddress = wallets.map((w) => w.address);

      // Expect that the old wallet address is not included in the returned results
      expect(returnedCryptoAddress).to.not.include(cryptoAddress);
    });

    it("should query wallets created in the past 7 days", async () => {
      // Create a new wallet
      const cryptoAddress = randomCryptoAddress();
      await global.walletRepo.saveWallet(cryptoAddress, "test_entity", true);

      // Move time forward by 6 days
      clock.setSystemTime(new Date(Date.now() + 6 * 24 * 60 * 60 * 1000));

      // Query wallets created in the past 7 days
      const wallets = await global.walletRepo.getWalletsCreatedPastWeek();

      expect(wallets).to.not.be.null;
      expect(wallets.length).to.be.greaterThan(0);
      const returnedCryptoAddress = wallets.map((w) => w.address);

      expect(returnedCryptoAddress).to.include(cryptoAddress);
    });
  });
});
