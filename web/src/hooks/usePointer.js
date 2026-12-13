import { useEffect, useRef } from "react";

// Tracks the mouse / touch position over the whole window.
// The canvas sits behind the page with pointer-events: none, so React Three
// Fiber's own pointer can't see the mouse - we listen on window instead.
// x and y go from -1 to 1 (like WebGL clip space). Stored in a ref so moving
// the mouse doesn't re-render React, the 3D scene just reads it every frame.
export function usePointer() {
  const pointer = useRef({ x: 0, y: 0, speed: 0, lastMove: 0 });

  useEffect(() => {
    function handleMove(event) {
      const x = (event.clientX / window.innerWidth) * 2 - 1;
      const y = -((event.clientY / window.innerHeight) * 2 - 1);
      const p = pointer.current;
      p.speed = Math.min(Math.hypot(x - p.x, y - p.y) * 8, 1);
      p.x = x;
      p.y = y;
      p.lastMove = performance.now();
    }

    window.addEventListener("pointermove", handleMove, { passive: true });
    return () => window.removeEventListener("pointermove", handleMove);
  }, []);

  return pointer;
}

// Speed only counts while the pointer is actually moving
export function getPointerSpeed(pointer) {
  const resting = performance.now() - pointer.lastMove > 120;
  return resting ? 0 : pointer.speed;
}
