import { createContext, useContext, useEffect, useState } from "react";

// One map per quick card for this visit. Keep readings out of browser storage and URLs.
export const WorkshopInputs = createContext<Map<string, unknown> | null>(null);

export function useWorkshopState<T>(key: string, initial: T) {
  const inputs = useContext(WorkshopInputs);
  const [value, setValue] = useState<T>(() =>
    inputs?.has(key) ? (inputs.get(key) as T) : initial,
  );
  useEffect(() => {
    inputs?.set(key, value);
  }, [inputs, key, value]);
  return [value, setValue] as const;
}
