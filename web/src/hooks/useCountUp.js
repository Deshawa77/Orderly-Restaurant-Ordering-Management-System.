import { useEffect, useRef, useState } from "react";
import { countUpValue } from "../utils/motion.js";
import { useReducedMotion } from "./useReducedMotion.js";

// Counts a number up to `target` over `duration` ms (used by the stat cards).
// When the target changes (e.g. after deleting an order) it counts from the
// number on screen to the new one. With reduced motion it shows the number
// straight away. Returns the target unchanged while it isn't a number yet.
export function useCountUp(target, duration = 900) {
  const [value, setValue] = useState(0);
  const shown = useRef(0);
  const reducedMotion = useReducedMotion();
  const animate = typeof target === "number" && !reducedMotion;

  useEffect(() => {
    if (!animate) return undefined;

    const from = shown.current;
    let start = null;
    let frame = requestAnimationFrame(function tick(now) {
      if (start === null) start = now;
      const progress = (now - start) / duration;
      const next = progress >= 1 ? target : countUpValue(from, target, progress);
      shown.current = next;
      setValue(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
    });

    return () => cancelAnimationFrame(frame);
  }, [animate, target, duration]);

  return animate ? value : target;
}
