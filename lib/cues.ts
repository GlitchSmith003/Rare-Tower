import { MORE_FIT } from "./more-cues.ts";

export type FitRule = {
  cues: string[];
  also?: string[];
  reject?: string[];
  leadOnly?: boolean;
};

export const FIT: Record<string, FitRule> = {
  handle: {
    cues: ["handle", "haft", "grip"],
    also: ["held", "carry", "carried", "handheld", "hand tool", "drinkware", "container", "tool", "bag", "utensil", "vessel"],
    reject: ["door", "building", "vehicle", "film", "album", "company"],
  },
  lid: { cues: ["lid", "cover", "sealed", "container", "jar", "pot", "box"] },
  teeth: { cues: ["teeth", "tooth", "serrated", "comb", "gear", "saw"] },
  pair: { cues: ["pair", "pairs", "two"] },
  drawer: { cues: ["kitchen", "utensil", "cook", "cutlery", "drawer", "food"] },
  uniform: { cues: ["uniform", "officer", "occupation", "profession", "worker", "job", "service"] },
  spins: { cues: ["spin", "rotate", "rotation", "wheel", "revol"] },
  wall: { cues: ["wall", "hang", "hung", "mounted"] },
  late: { cues: ["late", "delay", "traffic", "miss", "wait", "slow"] },
  shell: { cues: ["shell", "husk", "carapace", "exoskeleton"] },
  key: { cues: ["key", "lock", "unlock", "wind"] },
  stairs: { cues: ["stair", "steps", "staircase"] },
  melts: { cues: ["melt", "melting", "liquid", "wax", "ice"] },
  "red-food": { cues: ["red"], also: ["fruit", "vegetable", "food", "edible", "berry", "spice", "eat"] },
  hike: { cues: ["hik", "trail", "outdoor", "camp", "walk", "backpack", "travel"] },
  "house-sound": { cues: ["sound", "noise", "house", "home", "pipe", "door", "floor"] },
  garage: { cues: ["garage", "vehicle", "tool", "car", "storage", "workshop"] },
  wheels: { cues: ["wheel"], reject: ["car", "automobile", "motor car"] },
  blow: { cues: ["blow", "breath", "wind instrument", "candle", "hot"] },
  zipper: { cues: ["zipper", "zip"] },
  "ball-sport": { cues: ["ball"], also: ["sport", "game"] },
  toolbox: { cues: ["tool", "toolbox", "fastener", "workshop"] },
  charge: { cues: ["battery", "charg", "electric", "electronic", "power"] },
  "cook-liquid": { cues: ["liquid", "oil", "sauce", "cook", "water", "milk", "vinegar", "wine"] },
  "board-game": { cues: ["board game", "tabletop game"] },
  fold: { cues: ["fold", "folded", "folding"] },
  metal: { cues: ["metal", "alloy", "chemical element"] },
  underground: { cues: ["root", "tuber", "bulb", "underground", "soil", "fungus", "vegetable"] },
  river: { cues: ["river", "boat", "bridge", "ferry", "swim", "cross", "canoe", "raft"] },
  screen: { cues: ["screen", "display", "monitor"] },
  bakery: { cues: ["bak", "bread", "pastry", "dough", "smell", "aroma", "spice", "sugar", "flour"] },
  lock: { cues: ["lock", "door", "safe", "secure", "key"] },
  squeak: { cues: ["squeak", "sound", "noise", "hinge", "mouse", "shoe"] },
  container: { cues: ["container", "vessel", "box", "hold", "storage"] },
  sharpen: { cues: ["sharpen", "blade", "edge", "knife", "tool"] },
  dance: { cues: ["dance"] },
  roof: { cues: ["roof", "rooftop"] },
  breakfast: { cues: ["breakfast", "food", "dish", "bread", "egg", "meal"] },
  pocket: { cues: ["pocket", "small", "handheld", "carry", "portable", "wallet", "key"] },
  cold: { cues: ["cold", "freez", "ice", "winter", "chill", "frost"] },
  string: { cues: ["string", "cord", "rope", "thread"] },
  night: { cues: ["night", "nocturnal", "dark", "moon", "star", "evening"] },
  ...MORE_FIT,
};

function hasCue(hay: string, cue: string) {
  if (cue.length > 4) return hay.includes(cue);
  const escaped = cue.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^a-z])${escaped}s?(?:[^a-z]|$)`).test(hay);
}

export function articleFits(promptId: string, answer: string, article: string): boolean {
  const rule = FIT[promptId];
  if (!rule) return false;
  const hay = `${answer} ${article}`.toLowerCase();
  const said = answer.toLowerCase().trim();
  if (rule.reject?.some((word) => said === word || said.startsWith(`${word} `))) return false;
  if (!rule.cues.some((cue) => hasCue(hay, cue))) return false;
  if (rule.also && !rule.also.some((cue) => hasCue(hay, cue))) return false;
  return true;
}
