import { useInsertionEffect, useRef } from "react";

function useLatestRef<T>(value: T) {
  const ref = useRef<T>(value);

  useInsertionEffect(() => {
    ref.current = value;
  }, [value]);

  return ref;
}

export { useLatestRef };
