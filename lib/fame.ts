export type Tier = "basic" | "builder" | "professional" | "world";

const TIER_STORIES: Record<Tier, number> = {
  basic: 1,
  builder: 2,
  professional: 3,
  world: 4,
};

export function fameScore(sitelinks: number, monthlyViews: number): number {
  return sitelinks * 0.7 + Math.log10(monthlyViews + 1) * 18;
}

export function tierFromFame(sitelinks: number, monthlyViews: number): Tier {
  const fame = fameScore(sitelinks, monthlyViews);
  if (fame >= 230) return "basic";
  if (fame >= 150) return "builder";
  if (fame >= 95) return "professional";
  return "world";
}

export function storiesFor(tier: Tier): number {
  return TIER_STORIES[tier];
}

export function titleClose(answer: string, title: string): boolean {
  const clean = (value: string) =>
    value
      .toLowerCase()
      .replace(/\(.*?\)/g, " ")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  const said = clean(answer);
  const page = clean(title);
  if (!said || !page) return false;
  return said === page || `${said}s` === page || said === `${page}s`;
}

export function tierFromViews(monthlyViews: number): Tier {
  if (monthlyViews >= 60000) return "basic";
  if (monthlyViews >= 20000) return "builder";
  if (monthlyViews >= 6000) return "professional";
  return "world";
}
