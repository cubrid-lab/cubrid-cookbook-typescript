import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";

function loadConnection(rawPort: string | undefined) {
  const env = { ...process.env };
  if (rawPort === undefined) {
    delete env.CUBRID_PORT;
  } else {
    env.CUBRID_PORT = rawPort;
  }
  return spawnSync(
    process.execPath,
    ["-e", "const { connection } = require('./dist/src/connection.cjs'); console.log(connection.port);"],
    { encoding: "utf8", env },
  );
}

test("defaults CUBRID_PORT to 33000 when unset", () => {
  const res = loadConnection(undefined);
  assert.equal(res.status, 0, res.stderr);
  assert.equal(res.stdout.trim(), "33000");
});

test("accepts valid boundary CUBRID_PORT values", () => {
  for (const value of ["1", "65535"]) {
    const res = loadConnection(value);
    assert.equal(res.status, 0, `${value}: ${res.stderr}`);
    assert.equal(res.stdout.trim(), value);
  }
});

test("rejects blank, scientific, fractional, zero, and out-of-range CUBRID_PORT values", () => {
  for (const value of ["", " ", "3.3e4", "1.5", "0", "65536"]) {
    const res = loadConnection(value);
    assert.notEqual(res.status, 0, `expected failure for ${JSON.stringify(value)}`);
    assert.match(res.stderr, /CUBRID_PORT/, JSON.stringify(value));
  }
});

test("standalone first-connection example rejects invalid CUBRID_PORT without a broker", () => {
  const res = spawnSync(
    process.execPath,
    ["dist/examples/first-connection/index.mjs"],
    { encoding: "utf8", env: { ...process.env, CUBRID_PORT: "65536" } },
  );
  assert.notEqual(res.status, 0);
  assert.match(res.stderr, /CUBRID_PORT/);
});
