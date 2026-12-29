import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import test from "node:test";
import type { openStore } from "../src/store.mjs";
import { orderServer } from "../src/http.mjs";

const calls: string[] = [];
const store = {
  page: async () => {
    calls.push("page");
    return [];
  },
  byCustomer: async () => {
    calls.push("byCustomer");
    return [];
  },
  place: async () => {
    calls.push("place");
  },
} as unknown as ReturnType<typeof openStore>;

async function withServer(run: (url: string) => Promise<void>) {
  const server = orderServer(store);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address() as AddressInfo;
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close(error => error ? reject(error) : resolve());
    });
  }
}

test("unsupported methods advertise the methods supported by /orders", async () => {
  calls.length = 0;
  await withServer(async url => {
    for (const method of ["PUT", "PATCH", "DELETE", "OPTIONS"]) {
      const response = await fetch(`${url}/orders`, { method });
      assert.equal(response.status, 405, method);
      assert.equal(response.headers.get("allow"), "GET, POST", method);
      assert.deepEqual(await response.json(), { error: "Use GET or POST" });
    }
  });
  assert.deepEqual(calls, []);
});

test("an unknown route stays a 404 without an Allow header", async () => {
  calls.length = 0;
  await withServer(async url => {
    const response = await fetch(`${url}/missing`, { method: "PUT" });
    assert.equal(response.status, 404);
    assert.equal(response.headers.get("allow"), null);
    assert.deepEqual(await response.json(), { error: "Route not found" });
  });
  assert.deepEqual(calls, []);
});