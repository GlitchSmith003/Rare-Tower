"use client";

import { useEffect, useRef } from "react";

const W = 320;
const H = 540;
const GROUND_Y = 508;
const FLOOR_H = 28;
const TOWER_W = 118;
const BASE_X = 78;
const VIEW_TOP = 168;

const WALLS = [
  { wall: "#a34b38", mortar: "#7c3428", brick: "#b85a44", trim: "#6e2e24", glass: "#1a3348", lit: "#f3c56a" },
  { wall: "#8d8680", mortar: "#6a645e", brick: "#9c958e", trim: "#5c564f", glass: "#1a3348", lit: "#f3c56a" },
  { wall: "#3e6274", mortar: "#2c4856", brick: "#4d7386", trim: "#243e4a", glass: "#c5e7f2", lit: "#f3c56a" },
  { wall: "#c2a06c", mortar: "#8d7044", brick: "#d0b07c", trim: "#7a5e38", glass: "#1a3348", lit: "#f3c56a" },
];

function floorBox(index: number) {
  const inset = Math.min(18, Math.floor(index / 7) * 3);
  return { x: BASE_X + inset, w: TOWER_W - inset * 2 };
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function drawSky(ctx: CanvasRenderingContext2D, stories: number, frame: number) {
  const day = ["#3d86b5", "#4f97c4", "#6aadd0", "#86bdd8", "#a9d0e2", "#c5deea", "#dceaf0", "#eef3f4"];
  const dusk = ["#1a2744", "#2a3c62", "#4a4a68", "#7a564c", "#b56a42", "#d8884c", "#e8b06a", "#f3d7a4"];
  const night = ["#0c1224", "#141c34", "#1e2a4c", "#2c3458", "#3e3450", "#5a3844", "#8a4c38", "#c46a3c"];
  const bands = stories >= 24 ? night : stories >= 12 ? dusk : day;
  const bandH = Math.ceil(H / bands.length);
  for (let index = 0; index < bands.length; index += 1) px(ctx, 0, index * bandH, W, bandH, bands[index]);

  if (stories >= 18) {
    ctx.fillStyle = "#f4efe4";
    for (const [x, y] of [[18, 16], [52, 34], [96, 12], [140, 28], [188, 18], [240, 40], [286, 14], [70, 58]]) {
      if ((frame + x) % 90 < 60) ctx.fillRect(x, y, 2, 2);
    }
    px(ctx, 248, 36, 18, 18, "#f0e2b8");
    px(ctx, 254, 36, 12, 18, bands[1]);
  } else {
    const cloud = (x: number, y: number) => {
      px(ctx, x, y, 36, 8, "#f7f4ee");
      px(ctx, x + 8, y - 5, 18, 6, "#f7f4ee");
      px(ctx, x + 4, y + 6, 28, 3, "#e4eef3");
    };
    cloud(((frame * 0.28) % (W + 50)) - 36, 28);
    cloud(((frame * 0.16 + 140) % (W + 60)) - 40, 58);
  }

  px(ctx, 0, GROUND_Y - 46, 54, 46, "#6d7f8c");
  px(ctx, 8, GROUND_Y - 62, 28, 16, "#5c6d7a");
  px(ctx, 14, GROUND_Y - 54, 6, 6, "#d7e6ee");
  px(ctx, 26, GROUND_Y - 54, 6, 6, "#d7e6ee");
  px(ctx, 268, GROUND_Y - 38, 52, 38, "#7a6a58");
  px(ctx, 276, GROUND_Y - 52, 24, 14, "#6a5a4a");
}

function drawWindow(ctx: CanvasRenderingContext2D, x: number, y: number, lit: boolean, glass: string, glow: string) {
  px(ctx, x, y, 12, 14, "#2c241c");
  px(ctx, x + 1, y + 1, 10, 12, lit ? glow : glass);
  px(ctx, x + 1, y + 1, 3, 4, lit ? "#fff1c2" : "#d5eef6");
  px(ctx, x + 6, y + 1, 1, 12, "#2c241c");
  px(ctx, x + 1, y + 7, 10, 1, "#2c241c");
  px(ctx, x - 1, y + 14, 14, 2, "#d9d0c2");
}

function drawFloor(ctx: CanvasRenderingContext2D, index: number, y: number, stories: number) {
  const { x, w } = floorBox(index);
  const paint = WALLS[index % WALLS.length];
  const lit = stories >= 10 && (index + stories) % 3 !== 0;
  px(ctx, x, y, w, FLOOR_H - 1, paint.wall);
  for (let row = 0; row < 5; row += 1) {
    const yy = y + 2 + row * 4;
    px(ctx, x, yy, w, 1, paint.mortar);
    const shift = row % 2 === 0 ? 0 : 4;
    for (let brick = x + shift; brick < x + w - 2; brick += 8) {
      px(ctx, brick, yy - 3, 7, 3, paint.brick);
    }
  }
  px(ctx, x, y, w, 2, paint.trim);
  px(ctx, x, y + FLOOR_H - 3, w, 3, paint.trim);
  px(ctx, x - 2, y + FLOOR_H - 4, w + 4, 2, "#efe6d6");

  if (index === 0) {
    const doorX = x + Math.floor(w / 2) - 8;
    px(ctx, doorX, y + 8, 16, FLOOR_H - 9, "#3a2418");
    px(ctx, doorX + 2, y + 10, 12, FLOOR_H - 13, "#5a3824");
    px(ctx, doorX + 11, y + 16, 2, 2, "#f0b429");
    px(ctx, doorX - 2, y + FLOOR_H - 3, 20, 3, "#cfc3b0");
    drawWindow(ctx, x + 10, y + 8, lit, paint.glass, paint.lit);
    drawWindow(ctx, x + w - 22, y + 8, lit, paint.glass, paint.lit);
    return;
  }

  const panes = w > 96 ? 4 : 3;
  const span = panes * 12 + (panes - 1) * 8;
  let cursor = x + Math.floor((w - span) / 2);
  for (let pane = 0; pane < panes; pane += 1) {
    drawWindow(ctx, cursor, y + 7, lit && pane !== 1, paint.glass, paint.lit);
    cursor += 20;
  }
}

function drawWorker(ctx: CanvasRenderingContext2D, x: number, feet: number, frame: number, hat: string) {
  const bob = frame % 20 < 10 ? -1 : 0;
  px(ctx, x + 3, feet - 6, 3, 6, "#2a2118");
  px(ctx, x + 8, feet - 6, 3, 6, "#2a2118");
  px(ctx, x + 2, feet - 7, 5, 2, "#3a2a1c");
  px(ctx, x + 7, feet - 7, 5, 2, "#3a2a1c");
  px(ctx, x + 2, feet - 16 + bob, 10, 9, "#d85a32");
  px(ctx, x + 2, feet - 13 + bob, 10, 2, "#f0b429");
  px(ctx, x + 4, feet - 22 + bob, 6, 6, "#e0b090");
  px(ctx, x + 5, feet - 20 + bob, 1, 1, "#2c241c");
  px(ctx, x + 8, feet - 20 + bob, 1, 1, "#2c241c");
  px(ctx, x + 3, feet - 25 + bob, 8, 3, hat);
  px(ctx, x + 1, feet - 22 + bob, 12, 2, hat);
  px(ctx, x + 12, feet - 18 + bob, 2, 6, "#e0b090");
  if (frame % 20 < 10) {
    px(ctx, x + 13, feet - 24 + bob, 2, 8, "#8d6b42");
    px(ctx, x + 11, feet - 26 + bob, 6, 3, "#9aa3a8");
  } else {
    px(ctx, x + 12, feet - 14 + bob, 6, 2, "#8d6b42");
    px(ctx, x + 16, feet - 16 + bob, 3, 4, "#9aa3a8");
  }
}

function drawCrane(ctx: CanvasRenderingContext2D, stories: number, drop: number) {
  const box = floorBox(Math.max(stories - 1, 0));
  const hookX = box.x + Math.floor(box.w / 2);
  const roof = GROUND_Y - stories * FLOOR_H;
  const mastTop = roof - 54 - (drop > 0 ? 10 : 0);
  const mastX = BASE_X + TOWER_W + 22;
  for (let y = mastTop; y < GROUND_Y; y += 2) {
    px(ctx, mastX, y, 2, 2, "#c44a22");
    px(ctx, mastX + 6, y, 2, 2, "#c44a22");
    if (y % 8 === 0) px(ctx, mastX, y, 8, 1, "#f0b429");
  }
  px(ctx, mastX - 2, GROUND_Y - 4, 12, 4, "#5c5346");
  px(ctx, mastX + 8, mastTop + 6, 16, 10, "#2c241c");
  px(ctx, mastX + 10, mastTop + 8, 8, 5, "#8ec4de");
  px(ctx, hookX - 6, mastTop, mastX - hookX + 16, 3, "#f0b429");
  px(ctx, mastX + 8, mastTop, 18, 3, "#e0a020");
  px(ctx, mastX + 22, mastTop + 3, 6, 8, "#5c5346");
  const cableEnd = drop > 0 ? roof - Math.round(drop * 52) - 2 : roof - 18;
  px(ctx, hookX, mastTop + 3, 1, Math.max(2, cableEnd - mastTop - 3), "#2c241c");
  px(ctx, hookX - 4, cableEnd, 9, 3, "#3a332c");
  px(ctx, hookX - 2, cableEnd + 3, 5, 3, "#f0b429");
}

export function Tower({ stories, crew = true }: { stories: number; crew?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const targetRef = useRef(stories);
  const crewRef = useRef(crew);

  useEffect(() => {
    targetRef.current = stories;
  }, [stories]);

  useEffect(() => {
    crewRef.current = crew;
  }, [crew]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.imageSmoothingEnabled = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let shown = targetRef.current;
    let drop = 0;
    let frame = 0;
    let raf = 0;

    const tick = () => {
      frame += 1;
      const target = targetRef.current;
      if (shown > target) {
        shown = target;
        drop = 0;
      }
      if (drop > 0) drop = Math.max(0, drop - (reduced ? 1 : 0.025));
      else if (shown < target) {
        shown += 1;
        drop = reduced ? 0 : 1;
      }

      const roofWorld = GROUND_Y - shown * FLOOR_H;
      const cam = Math.min(0, roofWorld - VIEW_TOP);
      drawSky(ctx, shown, frame);
      ctx.save();
      ctx.translate(0, -cam);
      px(ctx, 0, GROUND_Y - 18, W, 18, "#6f8f55");
      px(ctx, 0, GROUND_Y, W, H - GROUND_Y + 40, "#c6a56e");
      for (let x = 0; x < W; x += 7) px(ctx, x, GROUND_Y + 6 + (x % 5), 3, 2, "#b08d58");
      px(ctx, 0, GROUND_Y, W, 3, "#87a86a");
      for (let x = 6; x < W; x += 16) {
        px(ctx, x, GROUND_Y - 6, 2, 6, "#4f7340");
        px(ctx, x + 3, GROUND_Y - 4, 2, 4, "#5d844c");
      }

      const seated = drop > 0 ? Math.max(0, shown - 1) : shown;
      px(ctx, BASE_X - 6, GROUND_Y - 6, TOWER_W + 12, 6, "#b7b1a6");
      px(ctx, BASE_X - 4, GROUND_Y - 8, TOWER_W + 8, 2, "#d5d0c6");
      for (let index = 0; index < seated; index += 1) {
        drawFloor(ctx, index, GROUND_Y - (index + 1) * FLOOR_H, shown);
      }
      if (drop > 0 && shown > 0) {
        drawFloor(ctx, shown - 1, GROUND_Y - shown * FLOOR_H - Math.round(drop * 52), shown);
      }
      if (crewRef.current) {
        const deck = GROUND_Y - Math.max(seated, 0) * FLOOR_H;
        const stand = floorBox(Math.max(seated - 1, 0));
        const left = seated === 0 ? BASE_X + 16 : stand.x + 10;
        drawWorker(ctx, left, deck, frame, "#f0b429");
        drawWorker(ctx, left + 22, deck, frame + 9, "#f4efe4");
      }
      drawCrane(ctx, shown, drop);
      ctx.restore();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      role="img"
      aria-label={
        stories === 0
          ? "An empty lot with a crane waiting for the first story."
          : `A pixel tower ${stories} ${stories === 1 ? "story" : "stories"} tall.`
      }
      className="mx-auto h-[min(72vh,640px)] w-auto max-w-full"
      style={{ imageRendering: "pixelated" }}
    />
  );
}
