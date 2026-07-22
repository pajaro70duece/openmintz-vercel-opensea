"use client";

import { useEffect, useRef } from "react";

const walkers = [
  { top: "18%", left: "15%", delay: "0s", duration: "10s", scale: 0.75 },
  { top: "31%", left: "58%", delay: "-3s", duration: "13s", scale: 0.6 },
  { top: "46%", left: "35%", delay: "-7s", duration: "11s", scale: 0.7 },
  { top: "67%", left: "14%", delay: "-1s", duration: "14s", scale: 0.55 },
  { top: "73%", left: "69%", delay: "-5s", duration: "12s", scale: 0.7 },
  { top: "54%", left: "79%", delay: "-9s", duration: "15s", scale: 0.5 },
];

export default function WorldBackground() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = root.current;
    if (!node) return;

    const move = (event: PointerEvent) => {
      const x = (event.clientX / window.innerWidth - 0.5) * -22;
      const y = (event.clientY / window.innerHeight - 0.5) * -14;
      node.style.setProperty("--parallax-x", `${x}px`);
      node.style.setProperty("--parallax-y", `${y}px`);
    };

    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  return (
    <div ref={root} className="world-stage" aria-hidden="true">
      <div className="world-image" />
      <div className="world-depth world-depth-one" />
      <div className="world-depth world-depth-two" />

      <div className="holo-orb orb-one" />
      <div className="holo-orb orb-two" />
      <div className="holo-ring ring-one" />
      <div className="holo-ring ring-two" />

      <div className="train-light">
        <span />
        <span />
        <span />
      </div>

      <div className="drone drone-one"><i /></div>
      <div className="drone drone-two"><i /></div>

      {walkers.map((walker, index) => (
        <div
          key={index}
          className="tiny-walker"
          style={{
            top: walker.top,
            left: walker.left,
            animationDelay: walker.delay,
            animationDuration: walker.duration,
            transform: `scale(${walker.scale})`,
          }}
        >
          <span className="walker-head" />
          <span className="walker-body" />
          <span className="walker-leg leg-left" />
          <span className="walker-leg leg-right" />
        </div>
      ))}

      {Array.from({ length: 18 }).map((_, index) => (
        <span
          key={index}
          className={`signal-dot signal-${(index % 6) + 1}`}
          style={{ animationDelay: `${index * -0.31}s` }}
        />
      ))}
    </div>
  );
}
