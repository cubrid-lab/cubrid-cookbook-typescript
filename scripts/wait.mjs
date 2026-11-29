import { setTimeout } from "node:timers/promises";
import { openStore } from "../dist/src/store.mjs";

for (let attempt = 1; ; attempt++) {
  const { pool } = openStore();
  try {
    const rows = await pool.query("SELECT VERSION() AS server_version");
    if (!String(rows[0].server_version).startsWith("11.4")) throw new Error(JSON.stringify(rows));
    console.log("CUBRID", rows[0].server_version);
    break;
  } catch (error) {
    if (attempt === 60) throw error;
    await setTimeout(2000);
  } finally {
    await pool.close();
  }
}
