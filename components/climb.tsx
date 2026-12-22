"use client";

import { FormEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { PixelCrew } from "@/components/pixel-crew";
import { Tower } from "@/components/tower";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getBest, getBestServer, rememberBest, subscribeBest } from "@/lib/best";
import { lastClimb, rememberClimb } from "@/lib/last-climb";
import {
  CLIMB_LENGTH,
  GOOD_SCORE,
  PROMPT_SECONDS,
  PROMPTS,
  TIER_LABEL,
  TIER_STORIES,
  TIERS,
  crewMood,
  drawClimb,
  matchAnswer,
  type Prompt,
  type Tier,
} from "@/lib/game";
import { musicMuted, setMusicMuted, startMusic } from "@/lib/music";

type Turn = {
  prompt: string;
  said: string;
  tier: Tier | null;
  stories: number;
  note: string;
};

type Judgment = {
  kind: "hit" | "miss";
  tier?: Tier;
  stories?: number;
  title?: string;
  source?: "ladder" | "wikipedia";
};

export function Climb() {
  const best = useSyncExternalStore(subscribeBest, getBest, getBestServer);
  const [deck, setDeck] = useState<Prompt[] | null>(null);
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState("");
  const [stories, setStories] = useState(0);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [pending, setPending] = useState<Turn | null>(null);
  const [beatBest, setBeatBest] = useState(false);
  const [seconds, setSeconds] = useState(PROMPT_SECONDS);
  const [nudge, setNudge] = useState("");
  const [checking, setChecking] = useState(false);
  const [muted, setMuted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const promptRef = useRef<Prompt | null>(null);
  const indexRef = useRef(0);
  const deckRef = useRef<Prompt[] | null>(null);
  const turnsRef = useRef<Turn[]>([]);
  const pendingRef = useRef<Turn | null>(null);
  const checkingRef = useRef(false);
  const deadlineRef = useRef(0);
  const pausedAtRef = useRef<number | null>(null);
  const pausedIndexRef = useRef(0);

  const prompt = deck?.[index] ?? null;
  const finished = deck !== null && index >= deck.length;
  const paused = pending !== null || checking;

  useEffect(() => {
    promptRef.current = prompt;
    indexRef.current = index;
    deckRef.current = deck;
    turnsRef.current = turns;
    pendingRef.current = pending;
    checkingRef.current = checking;
  }, [prompt, index, deck, turns, pending, checking]);

  useEffect(() => {
    if (deck && !paused && index < deck.length) inputRef.current?.focus({ preventScroll: true });
  }, [deck, paused, index, nudge]);

  useEffect(() => {
    if (!deck || index >= deck.length) return;
    deadlineRef.current = Date.now() + PROMPT_SECONDS * 1000;
  }, [deck, index]);

  useEffect(() => {
    if (paused) {
      pausedAtRef.current = Date.now();
      pausedIndexRef.current = index;
      return;
    }
    if (pausedAtRef.current && pausedIndexRef.current === index) {
      deadlineRef.current += Date.now() - pausedAtRef.current;
    }
    pausedAtRef.current = null;
  }, [paused, index]);

  useEffect(() => {
    if (!deck || paused || index >= deck.length) return;
    const id = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000));
      setSeconds(left);
      if (left > 0) return;
      window.clearInterval(id);
      if (pendingRef.current || checkingRef.current || !deckRef.current || !promptRef.current) return;
      const turn: Turn = {
        prompt: promptRef.current.text,
        said: "Clock ran out",
        tier: null,
        stories: 0,
        note: "Clock ran out",
      };
      const nextTurns = [...turnsRef.current, turn];
      const nextIndex = indexRef.current + 1;
      setTurns(nextTurns);
      setDraft("");
      setNudge("");
      setIndex(nextIndex);
      setSeconds(PROMPT_SECONDS);
      if (nextIndex >= deckRef.current.length) {
        const height = nextTurns.reduce((sum, item) => sum + item.stories, 0);
        setBeatBest(height > getBest());
        rememberBest(height);
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [deck, index, paused]);

  function start() {
    startMusic();
    setMuted(musicMuted());
    const nextDeck = drawClimb(PROMPTS, CLIMB_LENGTH, lastClimb());
    rememberClimb(nextDeck.map((item) => item.id));
    setDeck(nextDeck);
    setIndex(0);
    setDraft("");
    setStories(0);
    setTurns([]);
    setPending(null);
    setBeatBest(false);
    setSeconds(PROMPT_SECONDS);
    setNudge("");
    setChecking(false);
  }

  function accept(said: string, tier: Tier, storiesWon: number, note: string) {
    if (!prompt) return;
    setDraft("");
    setNudge("");
    setPending({
      prompt: prompt.text,
      said,
      tier,
      stories: storiesWon,
      note,
    });
    setStories((current) => current + storiesWon);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!prompt || pending || checking) return;
    const said = draft.trim();
    if (!said) return;

    const local = matchAnswer(prompt, said);
    if (local.kind === "hit") {
      accept(said, local.answer.tier, local.stories, "From the climb's own rarity ladder.");
      return;
    }

    setChecking(true);
    setNudge("Checking that answer…");
    try {
      const response = await fetch("/api/judge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ promptId: prompt.id, answer: said }),
      });
      if (!response.ok) {
        setNudge("Could not check that answer. Try again.");
        return;
      }
      const judgment = (await response.json()) as Judgment;
      if (judgment.kind !== "hit" || !judgment.tier || !judgment.stories) {
        setDraft("");
        setNudge("Not an answer. Try again.");
        return;
      }
      accept(
        said,
        judgment.tier,
        judgment.stories,
        judgment.source === "wikipedia"
          ? `Wikipedia knows this as ${judgment.title}. Rarity follows how widely that article is known.`
          : "From the climb's own rarity ladder.",
      );
    } catch {
      setNudge("Could not check that answer. Try again.");
    } finally {
      setChecking(false);
    }
  }

  function next() {
    if (!pending || !deck) return;
    const nextTurns = [...turns, pending];
    setTurns(nextTurns);
    setPending(null);
    setDraft("");
    setNudge("");
    const nextIndex = index + 1;
    setIndex(nextIndex);
    setSeconds(PROMPT_SECONDS);
    if (nextIndex >= deck.length) {
      const height = nextTurns.reduce((sum, turn) => sum + turn.stories, 0);
      setBeatBest(height > getBest());
      rememberBest(height);
    }
  }

  function toggleMute() {
    const nextMuted = !muted;
    setMuted(nextMuted);
    setMusicMuted(nextMuted);
  }

  const mood = crewMood(stories);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-3 py-4 sm:px-5 sm:py-6">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#e4572e]">Rare Tower</p>
          <h1 className="font-heading text-4xl leading-none uppercase sm:text-5xl">How high can you build?</h1>
        </div>
        <div className="flex items-center gap-3">
          {deck ? (
            <Button type="button" variant="outline" className="h-9 bg-[#f4efe4] text-[#2c241c]" onClick={toggleMute}>
              {muted ? "Music off" : "Music on"}
            </Button>
          ) : null}
          <p className="font-mono text-sm text-[#f4efe4]">
            Best climb <span className="text-[#f0b429]">{best}</span> {best === 1 ? "story" : "stories"}
          </p>
        </div>
      </header>

      {!deck ? (
        <section className="overflow-hidden border-l-8 border-[#e4572e] bg-[#f4efe4] text-[#2c241c] shadow-[0_18px_50px_rgba(8,10,20,0.45)]">
          <div className="px-3 pt-4">
            <div className="mx-auto max-w-xl bg-[#1c2748] p-2">
              <PixelCrew mood="title" />
            </div>
          </div>
          <div className="p-5 sm:p-7">
            <Button type="button" className="h-12 px-6 text-base" onClick={start}>
              Start
            </Button>
            <p className="mt-4 max-w-xl text-base leading-7">
              Ten prompts, drawn at random from a large bank, twenty-five seconds each. A new climb leaves out the prompts from the last one. Type any answer that fits and hit Enter. A correct answer pauses the climb so you can review it.
            </p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {TIERS.map((tier) => (
                <li key={tier} className="flex items-baseline justify-between border border-[#e4d8c4] bg-white/70 px-3 py-2">
                  <span className="font-heading text-xl uppercase">{TIER_LABEL[tier]}</span>
                  <span className="font-mono text-sm">
                    {TIER_STORIES[tier]} {TIER_STORIES[tier] === 1 ? "story" : "stories"}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm leading-6 text-[#5c5346]">
              Answers are checked against a wide knowledge lookup, not a short closed list. A miss clears the box so you can try again before the clock runs out.
            </p>
          </div>
        </section>
      ) : (
        <section className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(240px,0.72fr)]">
          <div className="border border-[#d9cbb6] bg-[#1c2748] p-2 shadow-[0_18px_50px_rgba(8,10,20,0.45)]">
            <Tower stories={stories} crew={!finished} />
            <p className="mt-2 text-center font-heading text-3xl uppercase leading-none text-[#f4efe4]">
              {stories} {stories === 1 ? "story" : "stories"}
            </p>
          </div>

          <div className="border-l-4 border-[#e4572e] bg-[#f4efe4] p-3 text-[#2c241c] sm:p-4">
            {finished ? (
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#9c4a3c]">Climb over</p>
                <h2 className="font-heading text-3xl uppercase leading-none">Topped out at {stories}</h2>
                <p className="mt-2 text-sm leading-6 text-[#5c5346]">
                  {mood === "happy"
                    ? `${GOOD_SCORE} stories or more is a good climb.`
                    : `${GOOD_SCORE} stories is a good climb.`}{" "}
                  {beatBest ? "That is a new best." : stories === best && stories > 0 ? "You matched your best climb." : `Your best is still ${best}.`}
                </p>
                <ol className="mt-3 grid max-h-[58vh] gap-2 overflow-auto">
                  {turns.map((turn, turnIndex) => (
                    <li key={`${turn.prompt}-${turnIndex}`} className="border border-[#e4d8c4] bg-white/70 px-2 py-2">
                      <p className="text-xs text-[#5c5346]">{turn.prompt}</p>
                      <p className="mt-1 flex flex-wrap items-baseline justify-between gap-2 text-sm">
                        <span>{turn.said}</span>
                        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#9c4a3c]">
                          {turn.tier ? `${TIER_LABEL[turn.tier]} · +${turn.stories}` : "Clock ran out · +0"}
                        </span>
                      </p>
                    </li>
                  ))}
                </ol>
                <Button type="button" className="mt-4 h-10 px-4" onClick={start}>
                  Climb again
                </Button>
              </div>
            ) : prompt ? (
              <div>
                <div className="flex items-start justify-between gap-3">
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#9c4a3c]">
                    Prompt {index + 1} of {CLIMB_LENGTH}
                  </p>
                  <p
                    className={`font-heading text-3xl leading-none ${seconds <= 5 && !paused ? "text-[#e4572e]" : "text-[#2c241c]"}`}
                    aria-live="polite"
                  >
                    {paused ? "Paused" : seconds}
                  </p>
                </div>
                <h2 className="mt-2 font-heading text-3xl leading-none uppercase">{prompt.text}</h2>
                <form className="mt-4 flex flex-col gap-2" onSubmit={submit}>
                  <label className="sr-only" htmlFor="answer">
                    Your answer
                  </label>
                  <Input
                    id="answer"
                    value={draft}
                    onChange={(event) => {
                      setDraft(event.target.value);
                      if (nudge) setNudge("");
                    }}
                    disabled={paused}
                    autoComplete="off"
                    ref={inputRef}
                    maxLength={60}
                    placeholder="Type an answer"
                    className="h-10 bg-white text-base"
                  />
                  <Button type="submit" className="h-10 px-4" disabled={paused || draft.trim() === ""}>
                    Build
                  </Button>
                </form>

                {nudge ? (
                  <p className="mt-3 font-heading text-xl uppercase text-[#9c4a3c]" aria-live="assertive">
                    {nudge}
                  </p>
                ) : null}

                {pending ? (
                  <div className="mt-3 border border-[#e4d8c4] bg-white/80 px-3 py-3" aria-live="polite">
                    <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#9c4a3c]">Review</p>
                    <p className="font-heading text-2xl uppercase leading-none">{TIER_LABEL[pending.tier ?? "basic"]}</p>
                    <p className="mt-1 text-sm leading-6">
                      “{pending.said}” sets {pending.stories} {pending.stories === 1 ? "story" : "stories"}.
                    </p>
                    <p className="mt-1 text-xs leading-5 text-[#5c5346]">{pending.note}</p>
                    <Button type="button" className="mt-3 h-10 px-4" onClick={next}>
                      {index + 1 >= CLIMB_LENGTH ? "See the height" : "Continue"}
                    </Button>
                  </div>
                ) : (
                  <p className="mt-3 text-xs leading-5 text-[#5c5346]">A wrong answer clears the box. The clock keeps going until you land one that fits.</p>
                )}
              </div>
            ) : null}
          </div>
        </section>
      )}
    </main>
  );
}
