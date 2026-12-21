"use client";

import { useEffect, useState } from "react";

/**
 * Returns a value that only updates after `value` has stopped changing for
 * `delayMs`. Used for search boxes so typing does not fire a request per key.
 */
export function useDebouncedValue<T>(value: T, delayMs = 350): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debouncedValue;
}
