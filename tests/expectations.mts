import { readFileSync } from "node:fs";

// Published packages these checks install, and whether each contains the fixes that package owns.
// cubrid-client: typed CommonJS resolution and local DATETIME decoding. drizzle-cubrid: exact NUMERIC relation keys.
// 1.4.0 is the driver floor of drizzle-cubrid 0.x and predates both driver fixes; 1.7.0 and later carry both.
const published: Record<string, Record<string, boolean>> = {
  "cubrid-client": { "1.4.0": false, "1.7.0": true, "1.7.1": true, "1.7.2": true },
  "drizzle-cubrid": { "0.3.3": true, "0.4.0": true },
};
const profiles = ["released", "candidate", "driver-release", "adapter-release"];

export function expectations() {
  const profile = process.env.COOKBOOK_PROFILE ?? "released";
  if (!profiles.includes(profile)) throw new Error(`Unknown COOKBOOK_PROFILE ${profile}`);
  // A candidate must always carry its own fixes, whatever version it declares.
  const candidates = {
    "cubrid-client": profile === "candidate" || profile === "driver-release",
    "drizzle-cubrid": profile === "candidate" || profile === "adapter-release",
  };
  const expect = (name: keyof typeof candidates) => {
    const { version } = JSON.parse(readFileSync(
      new URL(`../../node_modules/${name}/package.json`, import.meta.url), "utf8")) as { version: string };
    if (candidates[name]) return { name, version, source: "candidate", fixed: true };
    const fixed = published[name][version];
    if (fixed === undefined) throw new Error(`No recorded expectation for published ${name}@${version}`);
    return { name, version, source: "published", fixed };
  };
  return { profile, driver: expect("cubrid-client"), adapter: expect("drizzle-cubrid") };
}
