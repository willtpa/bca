const crypto = require("crypto");

export function randomCryptoAddress() {
  return `0x${crypto.randomBytes(20).toString("hex")}`;
}
