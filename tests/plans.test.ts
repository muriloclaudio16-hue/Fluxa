import { describe, expect, it } from "vitest";
import { PLAN_LIMITS, canAdd, effectivePlan, isPremium } from "@/lib/plans";
import { parseBRLToCents } from "@/lib/format";

describe("planos e limites", () => {
  it("grátis: 1 cartão, 2 metas, previsão de 3 meses", () => {
    expect(PLAN_LIMITS.free.maxCards).toBe(1);
    expect(PLAN_LIMITS.free.maxGoals).toBe(2);
    expect(PLAN_LIMITS.free.forecastMonths).toBe(3);
    expect(PLAN_LIMITS.free.reports).toBe(false);
    expect(canAdd(0, PLAN_LIMITS.free.maxCards)).toBe(true);
    expect(canAdd(1, PLAN_LIMITS.free.maxCards)).toBe(false);
  });

  it("premium: ilimitado e previsão de 12 meses", () => {
    expect(PLAN_LIMITS.premium.forecastMonths).toBe(12);
    expect(canAdd(99, PLAN_LIMITS.premium.maxCards)).toBe(true);
  });

  it("premium vencido volta a ser grátis", () => {
    const now = new Date("2026-06-01T12:00:00Z");
    expect(
      isPremium({ plan: "premium", premium_until: "2026-05-01T00:00:00Z" }, now),
    ).toBe(false);
    expect(
      effectivePlan(
        { plan: "premium", premium_until: "2027-05-01T00:00:00Z" },
        now,
      ),
    ).toBe("premium");
    expect(isPremium(null, now)).toBe(false);
  });
});

describe("parse de valores em BRL", () => {
  it("aceita formatos brasileiros", () => {
    expect(parseBRLToCents("1.234,56")).toBe(123456);
    expect(parseBRLToCents("50")).toBe(5000);
    expect(parseBRLToCents("R$ 14,90")).toBe(1490);
    expect(parseBRLToCents("abc")).toBeNull();
    expect(parseBRLToCents("")).toBeNull();
  });
});
