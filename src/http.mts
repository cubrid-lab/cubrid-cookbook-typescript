import { createServer } from "node:http";
import type { openStore } from "./store.mjs";

export function orderServer(store: ReturnType<typeof openStore>) {
  return createServer(async (req, res) => {
    const send = (status: number, value: unknown, headers: Record<string, string> = {}) => {
      res.writeHead(status, { "content-type": "application/json", ...headers });
      res.end(JSON.stringify(value));
    };
    try {
      const { pathname, searchParams } = new URL(req.url ?? "/", "http://localhost");
      if (pathname !== "/orders") return send(404, { error: "Route not found" });
      if (req.method === "POST") {
        const mediaType = req.headers["content-type"]?.split(";")[0].trim().toLowerCase();
        if (mediaType !== "application/json") return send(415, { error: "Use application/json" });
        const chunks: Buffer[] = [];
        let bytes = 0;
        for await (const chunk of req) {
          bytes += chunk.length;
          if (bytes > 4096) return send(413, { error: "Order exceeds 4 KiB" });
          chunks.push(chunk);
        }
        let input: unknown;
        try {
          input = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        } catch {
          return send(400, { error: "Expected a JSON order" });
        }
        if (!isOrder(input)) {
          return send(400, { error: "Supply id, customer, itemId and product" });
        }
        await store.place(input.id, input.customer, input.itemId, input.product);
        return send(201, { id: input.id });
      }
      if (req.method !== "GET") {
        return send(405, { error: "Use GET or POST" }, { allow: "GET, POST" });
      }
      const customer = searchParams.get("customer");
      if (customer !== null && !validText(customer)) {
        return send(400, { error: "Use a customer name of 1–100 characters" });
      }

      // Number("") is 0, so an empty value must not pass as offset 0.
      if (searchParams.get("limit")?.trim() === "" || searchParams.get("offset")?.trim() === "") {
        return send(400, { error: "Give limit and offset a value, or leave them out" });
      }
      const limit = Number(searchParams.get("limit") ?? "20");
      const offset = Number(searchParams.get("offset") ?? "0");
      if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100 || !Number.isSafeInteger(offset) || offset < 0) {
        return send(400, { error: "Use limit 1–100 and a nonnegative integer offset" });
      }
      send(200, customer === null ? await store.page(limit, offset) : await store.byCustomer(customer, limit, offset));
    } catch (error) {
      if (error && typeof error === "object" && "kind" in error && error.kind === "unique-violation") {
        return send(409, { error: "Order or item ID already exists" });
      }
      console.error(error);
      send(500, { error: "Order query failed" });
    }
  });
}

function validId(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0 && value <= 2147483647;
}

function validText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 100;
}

function isOrder(value: unknown): value is { id: number; itemId: number; customer: string; product: string } {
  if (value === null || typeof value !== "object") return false;
  return "id" in value && validId(value.id) && "itemId" in value && validId(value.itemId) &&
    "customer" in value && validText(value.customer) && "product" in value && validText(value.product);
}
