import { FIT, articleFits } from "./cues";
import { storiesFor, tierFromFame, tierFromViews, titleClose } from "./fame";
import { PROMPTS, matchAnswer, normalizeAnswer, type Tier } from "./game";

export type Judgment =
  | { kind: "hit"; tier: Tier; stories: number; title: string; source: "ladder" | "wikipedia" }
  | { kind: "miss" }
  | { kind: "error" };

const UA = "RareTower/1.0 (https://cursor.com; quiz answer check)";
const cache = new Map<string, Judgment>();

async function wiki(params: Record<string, string>) {
  const url = new URL("https://en.wikipedia.org/w/api.php");
  url.search = new URLSearchParams({ format: "json", origin: "*", ...params }).toString();
  const response = await fetch(url, { headers: { "User-Agent": UA }, cache: "no-store" });
  if (!response.ok) throw new Error("wikipedia");
  return response.json() as Promise<Record<string, unknown>>;
}

async function monthlyViews(title: string): Promise<number> {
  const encoded = encodeURIComponent(title.replace(/ /g, "_"));
  const url = `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/${encoded}/monthly/2025110100/2025120100`;
  const response = await fetch(url, { headers: { "User-Agent": UA }, cache: "no-store" });
  if (!response.ok) return 0;
  const data = (await response.json()) as { items?: { views: number }[] };
  return data.items?.[0]?.views ?? 0;
}

async function sitelinks(qid: string | undefined): Promise<number> {
  if (!qid) return 0;
  const url = new URL("https://www.wikidata.org/w/api.php");
  url.search = new URLSearchParams({
    action: "wbgetentities",
    ids: qid,
    props: "sitelinks",
    format: "json",
  }).toString();
  const response = await fetch(url, { headers: { "User-Agent": UA }, cache: "no-store" });
  if (!response.ok) return 0;
  const data = (await response.json()) as { entities?: Record<string, { sitelinks?: Record<string, unknown> }> };
  return Object.keys(data.entities?.[qid]?.sitelinks ?? {}).length;
}

type Page = {
  title?: string;
  missing?: boolean;
  extract?: string;
  description?: string;
  pageprops?: { wikibase_item?: string; disambiguation?: string };
  categories?: { title: string }[];
};

async function loadPage(title: string): Promise<Page | null> {
  const data = await wiki({
    action: "query",
    titles: title,
    redirects: "1",
    prop: "extracts|description|pageprops|categories",
    explaintext: "1",
    exchars: "3500",
    cllimit: "30",
  });
  const query = data.query as { pages?: Record<string, Page> } | undefined;
  const page = query?.pages ? Object.values(query.pages)[0] : undefined;
  if (!page || page.missing) return null;
  return page;
}

async function searchTitles(answer: string): Promise<string[]> {
  const data = await wiki({
    action: "query",
    list: "search",
    srsearch: answer,
    srlimit: "6",
  });
  const query = data.query as { search?: { title: string }[] } | undefined;
  return (query?.search ?? []).map((hit) => hit.title);
}

export async function judgeAnswer(promptId: string, raw: string): Promise<Judgment> {
  const prompt = PROMPTS.find((item) => item.id === promptId);
  const said = raw.trim();
  if (!prompt || !said) return { kind: "miss" };

  const local = matchAnswer(prompt, said);
  if (local.kind === "hit") {
    return {
      kind: "hit",
      tier: local.answer.tier,
      stories: local.stories,
      title: local.answer.label,
      source: "ladder",
    };
  }

  const key = `${promptId}:${normalizeAnswer(said)}`;
  const cached = cache.get(key);
  if (cached) return cached;

  try {
    const titles = [said, ...(await searchTitles(said))];
    let chosen: Page | null = null;
    for (const title of titles) {
      if (title !== said && !titleClose(said, title)) continue;
      const page = await loadPage(title);
      if (!page || page.pageprops?.disambiguation !== undefined) continue;
      chosen = page;
      break;
    }
    if (!chosen?.title) {
      const miss = { kind: "miss" } as const;
      cache.set(key, miss);
      return miss;
    }
    const extract = chosen.extract ?? "";
    const lead = `${chosen.title} ${chosen.description ?? ""} ${extract.split(/(?<=\.)\s/)[0] ?? ""}`;
    const opening = `${chosen.title} ${chosen.description ?? ""} ${extract.slice(0, 900)}`;
    const article = FIT[promptId]?.leadOnly ? lead : opening;
    if (!articleFits(promptId, said, article)) {
      const miss = { kind: "miss" } as const;
      cache.set(key, miss);
      return miss;
    }
    const [views, links] = await Promise.all([monthlyViews(chosen.title), sitelinks(chosen.pageprops?.wikibase_item)]);
    const element = /\bchemical element\b/i.test(article);
    const tier = element ? tierFromViews(views) : tierFromFame(links, views);
    const hit: Judgment = { kind: "hit", tier, stories: storiesFor(tier), title: chosen.title, source: "wikipedia" };
    cache.set(key, hit);
    return hit;
  } catch {
    return { kind: "error" };
  }
}
