import { describe, expect, it } from "vitest";
import { db, resetDb } from "../src/db";
import {
  computeTotals,
  isPriceLockActive,
  lastSinglePenDispatch,
} from "../src/lib/pricing";
import type { Order } from "../src/types";

const DAY = 24 * 60 * 60 * 1000;
const now = new Date("2027-01-20T10:00:00Z");

describe("isPriceLockActive", () => {
  it("is off when there was no previous single pen", () => {
    expect(isPriceLockActive(null, now)).toBe(false);
  });
  it("is on 24 days after dispatch", () => {
    expect(isPriceLockActive(new Date(now.getTime() - 24 * DAY), now)).toBe(true);
  });
  it("is on 1 ms before the 25 days are up", () => {
    expect(isPriceLockActive(new Date(now.getTime() - 25 * DAY + 1), now)).toBe(true);
  });
  it("is off at exactly 25 days", () => {
    expect(isPriceLockActive(new Date(now.getTime() - 25 * DAY), now)).toBe(false);
  });
  it("is off 25 days and 1 hour after dispatch", () => {
    const dispatched = new Date(now.getTime() - 25 * DAY - 60 * 60 * 1000);
    expect(isPriceLockActive(dispatched, now)).toBe(false);
  });
});

describe("lastSinglePenDispatch", () => {
  resetDb();

  const dispatchedOrder = (productId: number, dispatchedAt: string): Order => ({
    id: 1,
    userId: "u_alice",
    status: "dispatched",
    lines: [{ productId, quantity: 1, unitPrice: "149.00" }],
    subtotal: "149.00",
    vat: "0.00",
    delivery: "4.99",
    total: "153.99",
    createdAt: new Date(dispatchedAt),
    dispatchedAt: new Date(dispatchedAt),
    paymentId: "pay_1",
  });

  it("uses the most recent pen dispatch, whatever the array order", () => {
    const older = dispatchedOrder(1, "2026-12-01T10:00:00Z");
    const newer = dispatchedOrder(2, "2027-01-10T10:00:00Z");
    const notAPen = dispatchedOrder(3, "2027-01-15T10:00:00Z");
    expect(lastSinglePenDispatch([older, newer, notAPen], db.products)).toEqual(
      newer.dispatchedAt,
    );
    expect(lastSinglePenDispatch([notAPen, newer, older], db.products)).toEqual(
      newer.dispatchedAt,
    );
  });
});

describe("computeTotals", () => {
  resetDb();

  it("adds delivery to a zero-VAT order", () => {
    const t = computeTotals(
      [{ productId: 1, quantity: 1, unitPrice: "109.00" }],
      db.products,
      "4.99",
    );
    expect(t).toEqual({
      subtotal: "109.00",
      vat: "0.00",
      delivery: "4.99",
      total: "113.99",
    });
  });

  it("keeps two decimals in the total", () => {
    const t = computeTotals(
      [{ productId: 1, quantity: 1, unitPrice: "3.51" }],
      db.products,
      "4.99",
    );
    expect(t.total).toBe("8.50");
  });

  it("works out the VAT included in a 20% item", () => {
    const t = computeTotals(
      [{ productId: 3, quantity: 1, unitPrice: "12.00" }],
      db.products,
      "4.99",
    );
    expect(t.vat).toBe("2.00");
    expect(t.total).toBe("16.99");
  });

  it("only counts VAT on the 20% items in a mixed order", () => {
    const t = computeTotals(
      [
        { productId: 1, quantity: 1, unitPrice: "109.00" },
        { productId: 4, quantity: 2, unitPrice: "3.50" },
      ],
      db.products,
      "4.99",
    );
    expect(t.vat).toBe("1.17");
    expect(t.total).toBe("120.99");
  });
});