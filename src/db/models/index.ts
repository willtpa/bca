import { CachedScreening } from "./cached-screening";
import { AuthorizedWallet } from "./authorized-wallet";

export interface Models {
  AuthorizedWallet: typeof AuthorizedWallet;
  CachedScreening: typeof CachedScreening;
}

export * from "./init-models";
