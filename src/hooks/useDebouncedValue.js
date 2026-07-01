import { useEffect, useState } from "react";

/**
 * useDebouncedValue
 * ----------------------------------------------------------------------------
 * Returns a copy of `value` that only updates after `delayMs` of no further
 * changes. Used on search inputs so filtering (currently in-memory, later a
 * real ProductService.search() / API call) doesn't run on every keystroke.
 * ----------------------------------------------------------------------------
 */
export function useDebouncedValue(value, delayMs = 250) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
