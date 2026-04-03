import { useEffect } from "react";
import { useLatestRef } from "./use-latest-ref";

function useObserver<T extends HTMLElement | null>(
  targetRef: React.RefObject<T>,
  onIntersect: () => void,
  deps: React.DependencyList = []
) {
  const onIntersectRef = useLatestRef(onIntersect);

  useEffect(() => {
    if (!targetRef.current) {
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        onIntersectRef.current();
      }
    });

    observer.observe(targetRef.current);

    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

export { useObserver };
