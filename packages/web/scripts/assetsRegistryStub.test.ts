/**
 * Contract test for the assets-registry web stub, in the web
 * package's node:test style, following the client stub contract
 * tests' pattern: the stub stands in for exactly the one export
 * react-native-svg's web build imports — `getAssetByID` — and it
 * resolves nothing whatever crosses, because no rendered
 * component uses svg image-asset resolution ARE the stub's
 * contract, observable without reading source.
 */
import assert from "node:assert/strict";
import test from "node:test";

import * as stub from "./assetsRegistryStub.ts";

await test("the stub exports exactly getAssetByID", () => {
  assert.deepEqual(Object.keys(stub).sort(), ["getAssetByID"]);
  assert.equal(typeof stub.getAssetByID, "function");
});

await test("getAssetByID resolves nothing", () => {
  const getAssetByID = stub.getAssetByID as () => unknown;
  assert.equal(getAssetByID(), undefined);
});

await test("getAssetByID resolves nothing for an asset id either", () => {
  const getAssetByID = stub.getAssetByID as (id?: unknown) => unknown;
  assert.equal(getAssetByID(1), undefined);
  assert.equal(getAssetByID("hero.png"), undefined);
  assert.equal(getAssetByID(undefined), undefined);
});
