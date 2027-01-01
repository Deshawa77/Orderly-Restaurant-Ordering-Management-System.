import { useEffect, useState } from "react";

// The current time, updated every `intervalMs`, for "3m ago" and "8 min left"
export function useNow(intervalMs = 15000) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);

  return now;
}
