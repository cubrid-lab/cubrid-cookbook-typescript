function parsePort(raw: string | undefined): number {
  if (raw === undefined) return 33000;
  if (!/^\d+$/.test(raw)) {
    throw new Error(`Invalid CUBRID_PORT=${JSON.stringify(raw)}: expected an integer from 1 to 65535`);
  }
  const port = Number(raw);
  if (port < 1 || port > 65535) {
    throw new Error(`Invalid CUBRID_PORT=${JSON.stringify(raw)}: expected an integer from 1 to 65535`);
  }
  return port;
}

export const connection = {
  host: process.env.CUBRID_HOST ?? "127.0.0.1",
  port: parsePort(process.env.CUBRID_PORT),
  database: process.env.CUBRID_DATABASE ?? "testdb",
  user: process.env.CUBRID_USER ?? "dba",
  password: process.env.CUBRID_PASSWORD ?? "",
};
