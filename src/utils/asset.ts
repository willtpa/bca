/**
 * Dictionary of asset labels used internally by TripleA across all repositories
 * Labels are concatenation of ${ASSET}_${NETWORK}
 * When network is undefined, defaults to the native blockchain network
 * ie. BTC = bitcoin network, ETH = erc20
 * Note: List not exhaustive, currently only include assets that are used for Payment and Payout Product
 *
 * TAG: introduce-new-asset-screening
 * When adding new asset, please introduce asset label here
 * Eg 1: Introducing DOT on Polkadot (asset on native blockchain)
 * DOT = "DOT" -> Asset = DOT, blockchain network = Polkadot
 *
 * Eg 2: Introducing USDT on BNB (asset on non-native blockchain)
 * USDT_BNB = "USDT_BNB" -> Asset = USDT, blockchain network = BNB
 */
export enum SUPPORTED_ASSETS {
  BTC = "BTC",
  ETH = "ETH",
  USDC = "USDC",
  USDC_TRC20 = "USDC_TRC20",
  USDT = "USDT",
  USDT_TRC20 = "USDT_TRC20",
}
