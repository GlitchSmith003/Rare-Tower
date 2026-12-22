import assert from "node:assert/strict";
import test from "node:test";
import {
  CLIMB_LENGTH,
  GOOD_SCORE,
  PROMPT_SECONDS,
  PROMPTS,
  TIERS,
  TIER_STORIES,
  crewMood,
  drawClimb,
  matchAnswer,
  normalizeAnswer,
  phrasesOf,
} from "./game.ts";

test("every prompt has all four rarity tiers and unique answers", () => {
  assert.ok(PROMPTS.length >= 120);
  const ids = new Set<string>();
  for (const prompt of PROMPTS) {
    assert.equal(ids.has(prompt.id), false, prompt.id);
    ids.add(prompt.id);
    const tiers = new Set(prompt.answers.map((answer) => answer.tier));
    for (const tier of TIERS) assert.equal(tiers.has(tier), true, `${prompt.id} ${tier}`);
    const seen = new Set<string>();
    for (const answer of prompt.answers) {
      for (const phrase of phrasesOf(answer)) {
        assert.equal(seen.has(phrase), false, `${prompt.id} ${phrase}`);
        seen.add(phrase);
      }
    }
  }
});

test("rarer answers build more stories", () => {
  assert.equal(TIER_STORIES.basic, 1);
  assert.equal(TIER_STORIES.builder, 2);
  assert.equal(TIER_STORIES.professional, 3);
  assert.equal(TIER_STORIES.world, 4);
});

test("answers match through case, articles, and aliases", () => {
  const handle = PROMPTS.find((prompt) => prompt.id === "handle");
  assert.ok(handle);
  const bucket = matchAnswer(handle, "A Bucket");
  assert.equal(bucket.kind, "hit");
  if (bucket.kind === "hit") {
    assert.equal(bucket.answer.tier, "basic");
    assert.equal(bucket.stories, 1);
  }
  const rare = matchAnswer(handle, "rifle case");
  assert.equal(rare.kind, "hit");
  if (rare.kind === "hit") {
    assert.equal(rare.answer.tier, "world");
    assert.equal(rare.stories, 4);
  }
  const alias = matchAnswer(handle, "gun case");
  assert.equal(alias.kind, "hit");
  assert.equal(matchAnswer(handle, "spaceship").kind, "miss");
  assert.equal(normalizeAnswer("  The Paint-Can! "), "paint can");
});

test("a round is ten prompts with twenty-five seconds each", () => {
  assert.equal(CLIMB_LENGTH, 10);
  assert.equal(PROMPT_SECONDS, 25);
  assert.equal(GOOD_SCORE, 20);
  assert.equal(crewMood(19), "sad");
  assert.equal(crewMood(20), "happy");
});

test("a climb deals distinct prompts", () => {
  const climb = drawClimb(PROMPTS);
  assert.equal(climb.length, CLIMB_LENGTH);
  assert.equal(new Set(climb.map((prompt) => prompt.id)).size, CLIMB_LENGTH);
});

test("the next climb skips the prompts from the last one", () => {
  const first = drawClimb(PROMPTS);
  const second = drawClimb(
    PROMPTS,
    CLIMB_LENGTH,
    first.map((prompt) => prompt.id),
  );
  const seen = new Set(first.map((prompt) => prompt.id));
  assert.equal(second.some((prompt) => seen.has(prompt.id)), false);
});

test("climbs are not dealt in one fixed order", () => {
  const firsts = new Set(Array.from({ length: 24 }, () => drawClimb(PROMPTS)[0]?.id));
  assert.ok(firsts.size > 1);
});
