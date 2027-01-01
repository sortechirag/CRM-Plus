import { useState } from 'react';

/** Set of selected ids that empties itself whenever `resetKey` changes. */
export function useSelection(resetKey: string) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [lastKey, setLastKey] = useState(resetKey);

  if (lastKey !== resetKey) {
    setLastKey(resetKey);
    setSelected(new Set());
  }

  const setMany = (ids: string[], on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
      return next;
    });

  const clear = () => setSelected(new Set());

  return { selected, setMany, clear };
}
