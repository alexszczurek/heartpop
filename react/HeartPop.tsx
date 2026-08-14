"use client";

// HeartPop — a like button with feel. MIT.
// https://github.com/alexszczurek/heartpop
// Deps: react, motion  (`npm i motion`)

import { useRef, useState } from "react";
import { motion, useAnimate, useReducedMotion } from "motion/react";

const PALETTE = ["#fa332a", "#ff5c8a", "#ff9433", "#ff5990", "#ff994d"];
const OUTLINE = "#d1d1d1";
const RED = "#fa332a";

type Particle = {
  id: number;
  angle: number;   // radians, direction of travel
  dist: number;    // how far it flies
  size: number;
  color: string;
  isHeart: boolean;
  flight: number;  // per-particle duration (s) — jitter breaks uniformity
  fall: number;    // gravity drift once momentum dies
  spin: number;    // degrees of tumble
};

let nextId = 0;

function makeBurst(count = 14): Particle[] {
  return Array.from({ length: count }, (_, i) => ({
    id: nextId++,
    angle: (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5,
    dist: 55 + Math.random() * 40,
    size: 5 + Math.random() * 5,
    color: PALETTE[(Math.random() * PALETTE.length) | 0],
    isHeart: Math.random() < 0.5,
    flight: 0.45 + Math.random() * 0.25,
    fall: 18 + Math.random() * 22,
    spin: (Math.random() - 0.5) * 140,
  }));
}

export default function HeartPop({ size = 120 }: { size?: number }) {
  const [liked, setLiked] = useState(false);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [scope, animate] = useAnimate();
  const reduceMotion = useReducedMotion();
  const likedRef = useRef(liked);
  likedRef.current = liked;

  const press = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    if (reduceMotion) return;
    // squash tracks the finger: deep when about to like, subtle when unliking
    animate(
      scope.current,
      { scale: likedRef.current ? 0.95 : 0.72 },
      { duration: 0.12, ease: [0.25, 0.46, 0.45, 0.94] }
    );
  };

  const release = async () => {
    const wasLiked = likedRef.current;
    setLiked(!wasLiked);

    if (reduceMotion) return; // gentler, not zero: the fill still fades (CSS below)

    if (wasLiked) {
      // unliking is quiet — the spring retargets from wherever scale is now
      animate(scope.current, { scale: 1 }, { duration: 0.15, ease: "easeOut" });
      return;
    }

    // burst spawns on release, same frame the pop starts
    setParticles((prev) => [...prev, ...makeBurst()]);

    // one clean overshoot (no bounce on the way up), then a single settle
    await animate(
      scope.current,
      { scale: 1.28 },
      { type: "spring", duration: 0.2, bounce: 0 }
    );
    animate(scope.current, { scale: 1 }, { type: "spring", duration: 0.5, bounce: 0.3 });
  };

  const cancel = () => {
    if (!reduceMotion) {
      animate(scope.current, { scale: 1 }, { duration: 0.15, ease: "easeOut" });
    }
  };

  return (
    <motion.button
      onPointerDown={press}
      onPointerUp={release}
      onPointerCancel={cancel}
      whileHover={reduceMotion ? undefined : { scale: 1.02 }}
      aria-pressed={liked}
      aria-label="Like"
      style={{
        position: "relative",
        border: 0,
        padding: 24, // generous hit area
        background: "none",
        cursor: "pointer",
        touchAction: "manipulation",
        WebkitTapHighlightColor: "transparent",
      }}
    >
      <span
        style={{
          position: "absolute",
          inset: 0,
          display: "grid",
          placeItems: "center",
          pointerEvents: "none",
        }}
      >
        {particles.map((p) => (
          <ParticleView
            key={p.id}
            p={p}
            onDone={() => setParticles((prev) => prev.filter((x) => x.id !== p.id))}
          />
        ))}
      </span>

      <motion.svg
        ref={scope}
        viewBox="0 0 24 24"
        width={size}
        height={size}
        aria-hidden
        style={{
          display: "block",
          fill: liked ? RED : "transparent",
          stroke: liked ? RED : OUTLINE,
          strokeWidth: 1.6,
          strokeLinejoin: "round",
          transition: "fill 150ms ease-out, stroke 150ms ease-out",
        }}
      >
        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
      </motion.svg>
    </motion.button>
  );
}

function ParticleView({ p, onDone }: { p: Particle; onDone: () => void }) {
  const x = Math.cos(p.angle);
  const y = Math.sin(p.angle);
  const spawn = 24; // launch from the heart's rim, not its center

  // nested wrappers: fling / gravity / body each own one transform
  return (
    <motion.span
      style={{ position: "absolute" }}
      initial={{ x: x * spawn, y: y * spawn }}
      animate={{ x: x * p.dist, y: y * p.dist }}
      // momentum: strong expo fling outward
      transition={{ duration: p.flight, ease: [0.19, 1, 0.22, 1] }}
    >
      <motion.span
        style={{ display: "block" }}
        initial={{ y: 0 }}
        animate={{ y: p.fall }}
        // gravity eases in as the fling decays — no dead stop in mid-air
        transition={{ duration: p.flight * 0.8, delay: p.flight * 0.3, ease: "easeIn" }}
      >
        <motion.span
          style={
            p.isHeart
              ? { display: "block", color: p.color, fontSize: p.size * 1.6, lineHeight: 1 }
              : {
                  display: "block",
                  background: p.color,
                  width: p.size,
                  height: p.size,
                  borderRadius: "50%",
                }
          }
          // pop in from 0.4 (nothing appears from nothing), tumble, fade while still moving
          initial={{ scale: 0.4, rotate: 0, opacity: 1 }}
          animate={{
            scale: [0.4, 1, 1, 0.3],
            rotate: [0, 0, p.spin * 0.6, p.spin],
            opacity: [1, 1, 1, 0],
          }}
          transition={{ duration: p.flight + 0.3, times: [0, 0.12, 0.45, 1], ease: "linear" }}
          onAnimationComplete={onDone}
        >
          {p.isHeart ? "♥" : null}
        </motion.span>
      </motion.span>
    </motion.span>
  );
}
