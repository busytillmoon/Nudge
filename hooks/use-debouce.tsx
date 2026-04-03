import {
  useState,
  useEffect,
  useCallback,
  useInsertionEffect,
  useRef,
} from "react";

export function useDebounceCallback<Fn extends (...arg: any[]) => unknown>(
  fn: Fn,
  debounceMs: number = 300
) {
  const timerRef = useRef<number | undefined>(undefined);
  const fnRef = useRef(fn);

  useInsertionEffect(() => {
    fnRef.current = fn;
  }, [fn]);

  const wrappedFn = useCallback(
    (...arg: Parameters<Fn>) => {
      if (timerRef) {
        clearTimeout(timerRef.current);
        timerRef.current = undefined;
      }

      timerRef.current = window.setTimeout(() => {
        fnRef.current(...arg);
      }, debounceMs);
    },
    [debounceMs]
  );

  useEffect(() => {
    return () => {
      if (timerRef) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  return wrappedFn;
}

export function useDebounceValue<T>(value: T, delay: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  const updateDebouncedValue = useDebounceCallback((newValue: T) => {
    setDebouncedValue(newValue);
  }, delay);

  useEffect(() => {
    updateDebouncedValue(value);
  }, [value, updateDebouncedValue]);

  return debouncedValue;
}
