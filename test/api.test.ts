import { beforeEach, describe, expect, it } from "vitest";
import { WEBHOOK_SECRET, app } from "../src/app";
import { db, resetDb } from "../src/db";

beforeEach(() => resetDb());

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  app.request(path, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });

const placeOrder = (userId: string, quantity = 1) =>
  post("/orders", { lines: [{ productId: 1, quantity }] }, { "x-user-id": userId });

const payWebhook = (orderId: number, paymentId: string) =>
  post(
    "/webhooks/payment",
    { orderId, paymentId, status: "paid" },
    { "x-webhook-secret": WEBHOOK_SECRET },
  );
const creditOf = (userId: string) => db.users.find((u) => u.id === userId)?.credit;

describe("API", () => {
  it("lists products", async () => {
    const res = await app.request("/products");
    expect(res.status).toBe(200);
    const json = (await res.json()) as { data: unknown[] };
    expect(json.data.length).toBe(4);
  });

  it("refuses to place an order without a user", async () => {
    const res = await post("/orders", { lines: [{ productId: 1, quantity: 1 }] });
    expect(res.status).toBe(401);
  });

  it("places an order at the standard price for a first-time customer", async () => {
    const res = await post(
      "/orders",
      { lines: [{ productId: 1, quantity: 1 }] },
      { "x-user-id": "u_alice" },
    );
    expect(res.status).toBe(201);
    const json = (await res.json()) as { data: { total: string; status: string } };
    expect(json.data.status).toBe("pending");
    expect(json.data.total).toBe("153.99");
  });

  it("only lets customers see their own orders", async () => {
    await placeOrder("u_bob");
    const asBob = await app.request("/orders/1", { headers: { "x-user-id": "u_bob" } });
    expect(asBob.status).toBe(200);
    const asAlice = await app.request("/orders/1", { headers: { "x-user-id": "u_alice" } });
    expect(asAlice.status).toBe(404);
  });

  it("gives the referral credit once when a webhook is repeated", async () => {
    await placeOrder("u_bob");
    expect((await payWebhook(1, "pay_1")).status).toBe(200);
    expect((await payWebhook(1, "pay_1")).status).toBe(200);
    expect(creditOf("u_alice")).toBe("5.00");
  });

  it("gives no referral credit for a second paid order", async () => {
    await placeOrder("u_bob");
    await placeOrder("u_bob");
    await payWebhook(1, "pay_1");
    await payWebhook(2, "pay_2");
    expect(db.orders.map((o) => o.status)).toEqual(["paid", "paid"]);
    expect(creditOf("u_alice")).toBe("5.00");
  });

  it("does not move a dispatched order back to paid", async () => {
    await placeOrder("u_bob");
    await payWebhook(1, "pay_1");
    const order = db.orders[0]!;
    order.status = "dispatched";
    order.dispatchedAt = new Date();
    expect((await payWebhook(1, "pay_1")).status).toBe(200);
    expect(order.status).toBe("dispatched");
  });

  it.each([0, -1, 0.5])("rejects a quantity of %s", async (quantity) => {
    expect((await placeOrder("u_alice", quantity)).status).toBe(400);
    expect(db.orders).toHaveLength(0);
  });

  it("rejects an unknown product", async () => {
    const res = await post(
      "/orders",
      { lines: [{ productId: 999, quantity: 1 }] },
      { "x-user-id": "u_alice" },
    );
    expect(res.status).toBe(400);
  });
});