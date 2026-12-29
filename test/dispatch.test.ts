import { describe, expect, it } from "vitest";
import { nextDispatchDate } from "../src/lib/dispatch";

const XMAS = [
  "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27", "2026-12-28",
  "2026-12-31", "2027-01-01", "2027-01-02",
];

describe("nextDispatchDate (Part 2)", () => {
  it("same day when approved on a weekday morning (winter, GMT)", () => {
    expect(nextDispatchDate(new Date("2027-01-11T09:00:00Z"))).toBe("2027-01-11");
  });
  it("next day when approved in the afternoon", () => {
    expect(nextDispatchDate(new Date("2027-01-11T12:30:00Z"))).toBe("2027-01-12");
  });
  it("Friday afternoon goes out on Monday", () => {
    expect(nextDispatchDate(new Date("2027-01-15T13:00:00Z"))).toBe("2027-01-18");
  });
  it("weekend approvals go out on Monday", () => {
    expect(nextDispatchDate(new Date("2027-01-16T09:00:00Z"))).toBe("2027-01-18");
  });
  it("skips closure dates", () => {
    expect(nextDispatchDate(new Date("2026-12-22T13:00:00Z"), XMAS)).toBe("2026-12-29");
  });
  // Add your own tests below (summer time, exactly 12:00, ...).

  describe("midday cutoff", () => {
    it("goes out the same day just before 12:00", () => {
      expect(nextDispatchDate(new Date("2027-01-11T11:59:59.999Z"))).toBe("2027-01-11");
    });
    it("goes out the next day at exactly 12:00", () => {
      expect(nextDispatchDate(new Date("2027-01-11T12:00:00Z"))).toBe("2027-01-12");
    });
  });

  describe("summer time (BST, one hour ahead of UTC)", () => {
    it("goes out the same day at 11:59 BST", () => {
      expect(nextDispatchDate(new Date("2027-07-12T10:59:00Z"))).toBe("2027-07-12");
    });
    it("goes out the next day at 12:00 BST, although it is 11:00 UTC", () => {
      expect(nextDispatchDate(new Date("2027-07-12T11:00:00Z"))).toBe("2027-07-13");
    });
    it("uses the UK date when it is already tomorrow in the UK", () => {
      // Monday 23:30 UTC is Tuesday 00:30 BST.
      expect(nextDispatchDate(new Date("2027-07-12T23:30:00Z"))).toBe("2027-07-13");
    });
    it("moves the cutoff when the clocks go forward (28 March 2027)", () => {
      expect(nextDispatchDate(new Date("2027-03-26T11:30:00Z"))).toBe("2027-03-26");
      expect(nextDispatchDate(new Date("2027-03-26T12:00:00Z"))).toBe("2027-03-29");
      expect(nextDispatchDate(new Date("2027-03-29T11:30:00Z"))).toBe("2027-03-30");
    });
  });

  describe("closures", () => {
    it("skips today when today is closed, even in the morning", () => {
      expect(nextDispatchDate(new Date("2027-01-11T09:00:00Z"), ["2027-01-11"])).toBe("2027-01-12");
    });
    it("skips a closed Friday and the weekend after it", () => {
      expect(nextDispatchDate(new Date("2027-01-14T13:00:00Z"), ["2027-01-15"])).toBe("2027-01-18");
    });
    it("skips a weekend and the closed Monday after it", () => {
      expect(nextDispatchDate(new Date("2027-01-15T13:00:00Z"), ["2027-01-18"])).toBe("2027-01-19");
    });
    it("crosses into the new year", () => {
      expect(nextDispatchDate(new Date("2026-12-30T13:00:00Z"), XMAS)).toBe("2027-01-04");
    });
  });
});