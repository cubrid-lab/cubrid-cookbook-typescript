import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { expectations } from "../dist/tests/expectations.mjs";

const { profile, driver, adapter } = expectations();
for (const p of [driver, adapter]) {
  console.log(`${p.name}@${p.version} (${p.source}): ${p.fixed ? "fixes required" : "documented gaps expected"}`);
}

// This parser is deliberately tested before any example opens a CUBRID pool.
runTest("dist/tests/server-port.test.mjs");
runTest("dist/tests/broker-port.test.mjs");

const compiler = spawnSync(process.execPath, ["node_modules/typescript/bin/tsc", "-p", "tsconfig.cjs.json"],
  { encoding: "utf8" });
if (compiler.error) throw compiler.error;
if (!driver.fixed) {
  assert.equal(compiler.status, 1, `cubrid-client@${driver.version} is expected to fail its CommonJS consumer compile`);
  const diagnostics = compiler.stdout.trim().split("\n");
  assert.equal(diagnostics.length, 1, compiler.stdout + compiler.stderr);
  assert.match(diagnostics[0], /tests\/imports\.cts\(\d+,\d+\): error TS1471: Module 'cubrid-client'/);
  const require = createRequire(import.meta.url);
  const { connection } = require("../dist/src/connection.cjs");
  const pool = require("cubrid-client").createPool(connection);
  try {
    assert.deepEqual(await pool.query("SELECT 42 AS id FROM db_root"), [{ id: 42 }]);
  } finally {
    await pool.close();
  }
  assert.equal(typeof require("drizzle-cubrid").drizzle, "function");
  assert.equal(typeof require("drizzle-cubrid/migrator").migrate, "function");
  console.log(`Confirmed TS1471 for require('cubrid-client') with cubrid-client@${driver.version}.`);
} else {
  assert.equal(compiler.status, 0, compiler.stdout + compiler.stderr);
  run("dist/tests/imports.cjs");
}
run("dist/examples/first-connection/index.mjs");
run("dist/tests/smoke.mjs");

function run(file) {
  const result = spawnSync(process.execPath, [file], {
    stdio: "inherit", env: { ...process.env, COOKBOOK_PROFILE: profile },
  });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, file);
}

function runTest(file) {
  const result = spawnSync(process.execPath, ["--test", file], { stdio: "inherit" });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, file);
}
