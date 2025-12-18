import axios from "axios";

/**
 * THIS IS A DUMMY USED FOR TEST STUBBING
 * DO NOT USE IN IMPLEMENTATION
 */
export const dummyEllipticAxiosInstance = axios.create({
  baseURL: "https://aml-api.elliptic.co",
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
    "x-access-key": "THIS-IS-NOT-A-LEGIT-KEY-PLS-REF-TO-.ENV-FILE",
  },
  timeout: 2000,
});
