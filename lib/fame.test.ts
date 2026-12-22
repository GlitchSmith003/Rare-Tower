import assert from "node:assert/strict";
import test from "node:test";
import { FIT, articleFits } from "./cues.ts";
import { PROMPTS } from "./game.ts";
import { tierFromFame, titleClose } from "./fame.ts";

test("every prompt has a fit rule", () => {
  for (const prompt of PROMPTS) {
    assert.ok(FIT[prompt.id], prompt.id);
  }
});

test("widely known topics rank above obscure ones", () => {
  assert.equal(tierFromFame(277, 81157), "basic");
  assert.equal(tierFromFame(12, 2964), "world");
  assert.equal(titleClose("watering can", "Watering can"), true);
  assert.equal(titleClose("watering can", "Banana"), false);
  assert.equal(titleClose("mambo", "Mambo No. 5"), false);
});

test("short cues match whole words", () => {
  assert.equal(articleFits("red-food", "banana", "A banana peel may have a variety of colors. It is an edible fruit."), false);
  assert.equal(articleFits("red-food", "beetroot", "Beetroot is a root vegetable also known as red beet."), true);
});

test("article cues accept a fitting object and reject a mismatch", () => {
  assert.equal(articleFits("handle", "watering can", "A watering can is a container, usually with a handle."), true);
  assert.equal(articleFits("handle", "banana", "A banana is an edible fruit."), false);
  assert.equal(articleFits("red-food", "beetroot", "Beetroot is a root vegetable also known as red beet."), true);
  assert.equal(articleFits("red-food", "banana", "A banana is an elongated edible fruit."), false);
  assert.equal(articleFits("metal", "osmium", "Osmium is a chemical element and a transition metal."), true);
});
