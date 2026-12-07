import { useEffect, useState } from 'react';

/**
 * Valeur qui ne suit `value` qu'après `delayMs` sans changement.
 * Évite de relancer un calcul coûteux (pagination) à chaque frappe.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
