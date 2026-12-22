"use client";

import { useEffect, useRef } from "react";

type Mood = "title" | "happy" | "sad";

function worker(
  ctx: CanvasRenderingContext2D,
  x: number,
  feet: number,
  bob: number,
  hat: string,
  mood: Mood,
) {
  const y = feet + bob;
  ctx.fillStyle = "#2c241c";
  ctx.fillRect(x + 3, y - 6, 3, 6);
  ctx.fillRect(x + 9, y - 6, 3, 6);
  ctx.fillStyle = "#e4572e";
  ctx.fillRect(x + 3, y - 16, 9, 10);
  ctx.fillStyle = "#e0b090";
  ctx.fillRect(x + 4, y - 22, 7, 6);
  ctx.fillStyle = hat;
  ctx.fillRect(x + 3, y - 25, 9, 3);
  ctx.fillRect(x + 1, y - 22, 13, 2);
  ctx.fillStyle = "#2c241c";
  if (mood === "sad") {
    ctx.fillRect(x + 5, y - 19, 2, 1);
    ctx.fillRect(x + 9, y - 19, 2, 1);
    ctx.fillRect(x + 6, y - 16, 4, 1);
  } else {
    ctx.fillRect(x + 5, y - 20, 2, 2);
    ctx.fillRect(x + 9, y - 20, 2, 2);
    ctx.fillRect(x + 6, y - 17, 4, 1);
    ctx.fillRect(x + 5, y - 16, 1, 1);
    ctx.fillRect(x + 10, y - 16, 1, 1);
  }
  if (mood === "happy" || mood === "title") {
    ctx.fillStyle = "#e0b090";
    ctx.fillRect(x - 1, y - 20 + (bob < 0 ? -2 : 0), 3, 3);
    ctx.fillRect(x + 13, y - 20 + (bob < 0 ? 0 : -2), 3, 3);
  } else {
    ctx.fillStyle = "#e0b090";
    ctx.fillRect(x, y - 12, 3, 3);
    ctx.fillRect(x + 12, y - 12, 3, 3);
  }
}

export function PixelCrew({ mood }: { mood: Mood }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.imageSmoothingEnabled = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let raf = 0;
    const tick = () => {
      frame += 1;
      const bounce = reduced ? 0 : Math.round(Math.sin(frame / 8) * 3);
      ctx.fillStyle = mood === "sad" ? "#3a3358" : "#6aadd0";
      ctx.fillRect(0, 0, 240, 140);
      ctx.fillStyle = mood === "sad" ? "#2a2118" : "#c6a56e";
      ctx.fillRect(0, 112, 240, 28);
      ctx.fillStyle = "#6f8f55";
      ctx.fillRect(0, 112, 240, 4);
      if (mood === "title") {
        ctx.fillStyle = "#f0b429";
        ctx.fillRect(168, 28, 4, 84);
        ctx.fillRect(118, 28, 54, 4);
        ctx.fillStyle = "#2c241c";
        ctx.fillRect(140, 32, 2, 18 + (reduced ? 0 : (frame % 40)));
        ctx.fillStyle = "#e4572e";
        ctx.fillRect(28, 78, 70, 34);
        ctx.fillStyle = "#f6c56b";
        ctx.fillRect(36, 86, 10, 10);
        ctx.fillRect(54, 86, 10, 10);
        ctx.fillRect(72, 86, 10, 10);
      }
      const hop = mood === "sad" ? 0 : bounce;
      worker(ctx, 78, 112, hop, "#f0b429", mood);
      worker(ctx, 112, 112, mood === "sad" ? 0 : -hop, "#f4efe4", mood);
      if (mood !== "title") worker(ctx, 146, 112, hop, "#e4572e", mood);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mood]);

  const label =
    mood === "title"
      ? "Pixel builders bouncing beside a crane and a half-built tower."
      : mood === "happy"
        ? "The crew is cheering beside the finished tower."
        : "The crew is slumped beside the tower.";

  return (
    <canvas
      ref={canvasRef}
      width={240}
      height={140}
      role="img"
      aria-label={label}
      className="h-auto w-full"
      style={{ imageRendering: "pixelated" }}
    />
  );
}
