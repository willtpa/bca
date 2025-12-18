import chai from "chai";
import chaiAsPromised from "chai-as-promised";
import { describe } from "mocha";
import sinon from "sinon";
import { retryPromiseFunctionByInterval } from "../../src/utils/promises/retry-promises";

const { expect } = chai;
chai.use(chaiAsPromised);

describe("Retry Promises on interval", () => {
  it("Can attempt to retry promise on interval", () => {
    const func = sinon.stub().rejects("API ERROR");

    const getInterval = (attempt: number) => (attempt < 3 ? 10 : false);

    expect(retryPromiseFunctionByInterval({ func, getInterval })).to.be
      .rejected;
  });

  it("Can attempt to retry promise case 2", async () => {
    const func = sinon.stub();
    func.onCall(0).rejects("API ERROR");
    func.onCall(1).resolves("API SUCCESS");

    const getInterval = (attempt: number) => (attempt < 3 ? 10 : false);

    const resp = await retryPromiseFunctionByInterval({ func, getInterval });

    expect(resp).to.equal("API SUCCESS");
    expect(func.callCount).to.equal(2);
  });
});
