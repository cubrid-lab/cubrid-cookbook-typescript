import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { orderServer } from "../src/http.mjs";
import type { openStore } from "../src/store.mjs";

// The smoke test uses limit=1 with offset=1, so swapping the two arguments at
// the HTTP boundary would pass it. These distinct values pin the order each
// read method receives, without a database.
function fakeStore() {
  const calls: unknown[][] = [];
  const store = {
    page: async (limit: number, offset: number) => {
      calls.push(["page", limit, offset]);
      return [];
    },
    byCustomer: async (customer: string, limit: number, offset: number) => {
      calls.push(["byCustomer", customer, limit, offset]);
      return [];
    },
    place: async () => {
      calls.push(["place"]);
    },
  };
  return { calls, store: store as unknown as ReturnType<typeof openStore> };
}

async function withServer(run: (url: string, calls: unknown[][]) => Promise<void>) {
  const { calls, store } = fakeStore();
  const server = orderServer(store);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    await run(`http://127.0.0.1:${(server.address() as AddressInfo).port}/orders`, calls);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
}

test("GET /orders passes limit before offset to page", async () => {
  await withServer(async (url, calls) => {
    const response = await fetch(url);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), []);
    assert.deepEqual(calls, [["page", 20, 0]]);
  });
  await withServer(async (url, calls) => {
    const response = await fetch(`${url}?limit=2&offset=7`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), []);
    assert.deepEqual(calls, [["page", 2, 7]]);
  });
});

test("GET /orders?customer passes name, limit, then offset to byCustomer", async () => {
  await withServer(async (url, calls) => {
    const response = await fetch(`${url}?customer=O%27Brien&limit=3&offset=8`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), []);
    assert.deepEqual(calls, [["byCustomer", "O'Brien", 3, 8]]);
  });
});

test("invalid pagination is refused before the store is touched", async () => {
  await withServer(async (url, calls) => {
    assert.equal((await fetch(`${url}?offset=-1`)).status, 400);
    assert.equal((await fetch(`${url}?limit=1.5`)).status, 400);
    assert.deepEqual(calls, []);
  });
});
