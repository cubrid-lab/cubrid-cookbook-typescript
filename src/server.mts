import { openStore } from "./store.mjs";
import { orderServer } from "./http.mjs";

const store = openStore();
const server = orderServer(store);
server.once("close", () => { void store.pool.close(); });
for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, () => server.close());
server.listen(Number(process.env.PORT ?? 3000), "127.0.0.1");
