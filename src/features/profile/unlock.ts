import { BADGES, TITLES } from "@/shared/constants/thresholds";

export function getUnlockedBadges(total: number) {
  return BADGES.filter(b => total >= b.threshold);
}

export function getUnlockedTitles(total: number) {
  return TITLES.filter(t => total >= t.threshold);
}
