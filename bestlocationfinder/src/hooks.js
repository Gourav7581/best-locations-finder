import { useCallback, useState } from "react";

const SAVED_KEY = "exploreplace-saved";

const readSaved = () => {
  try {
    const ids = JSON.parse(localStorage.getItem(SAVED_KEY));
    return new Set(Array.isArray(ids) ? ids : []);
  } catch {
    return new Set();
  }
};

export const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const useSavedPlaces = () => {
  const [saved, setSaved] = useState(readSaved);

  const toggleSaved = useCallback((id) => {
    setSaved((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      try {
        localStorage.setItem(SAVED_KEY, JSON.stringify([...next]));
      } catch {
        // Hearts still work for this visit when storage is unavailable.
      }
      return next;
    });
  }, []);

  return [saved, toggleSaved];
};
