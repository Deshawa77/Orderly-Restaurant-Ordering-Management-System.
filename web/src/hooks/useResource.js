import { useCallback, useEffect, useRef, useState } from "react";

// Loads data for a page and keeps it up to date.
//   const orders = useResource(() => getOrders(filters), JSON.stringify(filters), 10000);
// - load:   returns a promise with the data
// - key:    loads again when this text changes (e.g. the filters or an id)
// - pollMs: loads again every pollMs milliseconds (0 = never), but not
//           while the browser tab is hidden
// Returns { data, error, loading, reload, setData }. While a new key is
// loading, `data` is still the old data, so lists don't flash empty.
export function useResource(load, key = "", pollMs = 0) {
  const [result, setResult] = useState({ data: null, error: null, key: null });
  const loadRef = useRef(load);
  const versionRef = useRef(0); // makes late answers to old requests harmless

  useEffect(() => {
    loadRef.current = load;
  });

  const reload = useCallback(() => {
    const version = ++versionRef.current;
    return loadRef.current().then(
      (data) => {
        if (version === versionRef.current) setResult({ data, error: null, key });
      },
      (error) => {
        // After a failed refresh the last good data stays on the page
        if (version === versionRef.current) {
          setResult((current) => ({ data: current.key === key ? current.data : null, error, key }));
        }
      }
    );
  }, [key]);

  useEffect(() => {
    reload();
    const timer = pollMs
      ? setInterval(() => {
          if (!document.hidden) reload();
        }, pollMs)
      : 0;
    return () => {
      clearInterval(timer);
      // Any answer that arrives after this belongs to the old page or filter
      const version = versionRef;
      version.current++;
    };
  }, [reload, pollMs]);

  // For changes the page already knows about (a live event, a saved form)
  const setData = useCallback(
    (update) => {
      versionRef.current++; // an answer still on its way is older than this
      setResult((current) => ({
        data: typeof update === "function" ? update(current.data) : update,
        error: null,
        key,
      }));
    },
    [key]
  );

  return { data: result.data, error: result.error, loading: result.key !== key, reload, setData };
}
