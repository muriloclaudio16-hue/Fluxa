import type { Plan, Profile } from "./types";

export const PREMIUM_MONTHLY_CENTS = 1490;
export const PREMIUM_YEARLY_CENTS = 11990;

export interface PlanLimits {
  maxCards: number;
  maxGoals: number;
  forecastMonths: number;
  reports: boolean;
  exportData: boolean;
}

export const PLAN_LIMITS: Record<Plan, PlanLimits> = {
  free: {
    maxCards: 1,
    maxGoals: 2,
    forecastMonths: 3,
    reports: false,
    exportData: false,
  },
  premium: {
    maxCards: Number.POSITIVE_INFINITY,
    maxGoals: Number.POSITIVE_INFINITY,
    forecastMonths: 12,
    reports: true,
    exportData: true,
  },
};

export function isPremium(
  profile: Pick<Profile, "plan" | "premium_until"> | null,
  now: Date = new Date(),
): boolean {
  if (!profile || profile.plan !== "premium") return false;
  if (!profile.premium_until) return true;
  return new Date(profile.premium_until).getTime() > now.getTime();
}

export function effectivePlan(
  profile: Pick<Profile, "plan" | "premium_until"> | null,
  now: Date = new Date(),
): Plan {
  return isPremium(profile, now) ? "premium" : "free";
}

export function canAdd(currentCount: number, limit: number): boolean {
  return currentCount < limit;
}
