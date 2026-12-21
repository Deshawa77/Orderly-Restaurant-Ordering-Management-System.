// Small helpers for the dashboard animations
// (reduced motion is checked by hooks/useReducedMotion.js).

// True for a mouse or trackpad. Touch screens get no hover effects.
export function hasFinePointer() {
  return typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

// Ease-out curve: starts fast and slows down at the end (progress 0 to 1)
export function easeOutCubic(progress) {
  return 1 - Math.pow(1 - progress, 3);
}

// The number to show part-way through a count-up from `from` to `to`
export function countUpValue(from, to, progress) {
  const clamped = Math.min(1, Math.max(0, progress));
  return from + (to - from) * easeOutCubic(clamped);
}
