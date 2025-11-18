import {
  require_browser_ponyfill
} from "./chunk-6UURF3YX.js";
import "./chunk-IBMLFDCF.js";
import {
  __toESM
} from "./chunk-V4OQ3NZ2.js";

// node_modules/@midnight-ntwrk/midnight-js-fetch-zk-config-provider/node_modules/@midnight-ntwrk/midnight-js-types/dist/index.mjs
var InvalidProtocolSchemeError = class extends Error {
  invalidScheme;
  allowableSchemes;
  /**
   * @param invalidScheme The invalid scheme.
   * @param allowableSchemes The valid schemes that are allowed.
   */
  constructor(invalidScheme, allowableSchemes) {
    super(`Invalid protocol scheme: '${invalidScheme}'. Allowable schemes are one of: ${allowableSchemes.join(",")}`);
    this.invalidScheme = invalidScheme;
    this.allowableSchemes = allowableSchemes;
  }
};
var LogLevel;
(function(LogLevel2) {
  LogLevel2["INFO"] = "info";
  LogLevel2["WARN"] = "warn";
  LogLevel2["ERROR"] = "error";
  LogLevel2["FATAL"] = "fatal";
  LogLevel2["DEBUG"] = "debug";
  LogLevel2["TRACE"] = "trace";
})(LogLevel || (LogLevel = {}));
var createProverKey = (uint8Array) => {
  return uint8Array;
};
var createVerifierKey = (uint8Array) => {
  return uint8Array;
};
var createZKIR = (uint8Array) => {
  return uint8Array;
};
var ZKConfigProvider = class {
  /**
   * Retrieves the verifier keys produced by `compact` compiler for the given circuits.
   * @param circuitIds The circuit IDs of the verifier keys to retrieve.
   */
  async getVerifierKeys(circuitIds) {
    return Promise.all(circuitIds.map(async (id) => {
      const key = await this.getVerifierKey(id);
      return [id, key];
    }));
  }
  /**
   * Retrieves all zero-knowledge artifacts produced by `compact` compiler for the given circuit.
   * @param circuitId The circuit ID of the artifacts to retrieve.
   */
  async get(circuitId) {
    return {
      circuitId,
      proverKey: await this.getProverKey(circuitId),
      verifierKey: await this.getVerifierKey(circuitId),
      zkir: await this.getZKIR(circuitId)
    };
  }
};

// node_modules/@midnight-ntwrk/midnight-js-fetch-zk-config-provider/dist/index.mjs
var import_cross_fetch = __toESM(require_browser_ponyfill(), 1);
var KEY_PATH = "keys";
var PROVER_EXT = ".prover";
var VERIFIER_EXT = ".verifier";
var ZKIR_PATH = "zkir";
var ZKIR_EXT = ".bzkir";
var FetchZkConfigProvider = class extends ZKConfigProvider {
  baseURL;
  fetchFunc;
  /**
   * @param baseURL The endpoint to query for ZK artifacts.
   * @param fetchFunc The function to use to execute queries.
   */
  constructor(baseURL, fetchFunc = import_cross_fetch.fetch) {
    super();
    this.baseURL = baseURL;
    this.fetchFunc = fetchFunc;
    const urlObject = new URL(baseURL);
    if (urlObject.protocol !== "http:" && urlObject.protocol !== "https:") {
      throw new InvalidProtocolSchemeError(urlObject.protocol, ["http:", "https:"]);
    }
  }
  async sendRequest(url, circuitId, ext, responseType) {
    const response = await this.fetchFunc(`${this.baseURL}/${url}/${circuitId}${ext}`, {
      method: "GET"
    });
    if (response.ok) {
      return responseType === "text" ? await response.text() : await response.arrayBuffer().then((arrayBuffer) => new Uint8Array(arrayBuffer));
    }
    throw new Error(response.statusText);
  }
  getProverKey(circuitId) {
    return this.sendRequest(KEY_PATH, circuitId, PROVER_EXT, "arraybuffer").then(createProverKey);
  }
  getVerifierKey(circuitId) {
    return this.sendRequest(KEY_PATH, circuitId, VERIFIER_EXT, "arraybuffer").then(createVerifierKey);
  }
  getZKIR(circuitId) {
    return this.sendRequest(ZKIR_PATH, circuitId, ZKIR_EXT, "arraybuffer").then(createZKIR);
  }
};
export {
  FetchZkConfigProvider
};
//# sourceMappingURL=@midnight-ntwrk_midnight-js-fetch-zk-config-provider.js.map
