import { useEffect } from "react";
import { hasFinePointer } from "../utils/motion.js";
import { useReducedMotion } from "./useReducedMotion.js";

// Mouse effects for the admin pages, from one pointermove listener:
// 1. Every element with a `data-tilt` attribute tilts a little in 3D towards
//    the pointer. The position (--px and --py, from -0.5 to 0.5) is written
//    on the card and admin.css turns it into the tilt, glare and parallax.
// 2. The dining-room background (backdropRef) drifts slightly the other way
//    (--mx and --my), which gives the page some depth.
// Updates happen at most once per animation frame, and the browser pauses
// animation frames in a hidden tab. Off on touch screens and with reduced motion.
export function useTilt(backdropRef) {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!hasFinePointer() || reducedMotion) return undefined;

    let card = null; // the card under the pointer
    let pointer = null;
    let frame = 0;

    function release() {
      if (!card) return;
      card.classList.remove("is-tilting");
      card.style.removeProperty("--px");
      card.style.removeProperty("--py");
      card = null;
    }

    function draw() {
      frame = 0;
      const backdrop = backdropRef?.current;
      if (backdrop) {
        backdrop.style.setProperty("--mx", (pointer.clientX / window.innerWidth - 0.5).toFixed(3));
        backdrop.style.setProperty("--my", (pointer.clientY / window.innerHeight - 0.5).toFixed(3));
      }
      if (!card) return;
      const box = card.getBoundingClientRect();
      card.style.setProperty("--px", ((pointer.clientX - box.left) / box.width - 0.5).toFixed(3));
      card.style.setProperty("--py", ((pointer.clientY - box.top) / box.height - 0.5).toFixed(3));
    }

    function handleMove(event) {
      if (event.pointerType !== "mouse") return;
      const target = event.target instanceof Element ? event.target.closest("[data-tilt]") : null;
      if (target !== card) {
        release();
        card = target;
        if (card) card.classList.add("is-tilting");
      }
      pointer = event;
      if (!frame) frame = requestAnimationFrame(draw);
    }

    document.addEventListener("pointermove", handleMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", release);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", handleMove);
      document.documentElement.removeEventListener("pointerleave", release);
      release();
    };
  }, [backdropRef, reducedMotion]);
}
