import { useMemo } from 'react';

type RefCleanup = () => void;

function setRef<T>(
  ref: React.RefCallback<T> | React.MutableRefObject<T> | null,
  value: T
): RefCleanup | undefined {
  if (typeof ref === 'function') {
    const cleanup = ref(value);
    if (typeof cleanup === 'function') {
      return cleanup;
    }
  } else if (ref) {
    // oxlint-disable-next-line no-param-reassign
    ref.current = value;
  }

  return undefined;
}

export default function useForkRef<T>(
  refA: React.RefCallback<T> | React.MutableRefObject<T> | null,
  refB: React.RefCallback<T> | React.MutableRefObject<T> | null
): React.RefCallback<T> | null {
  return useMemo(() => {
    if (refA == null && refB == null) {
      return null;
    }

    return refValue => {
      const cleanupA = setRef(refA, refValue as T);
      const cleanupB = setRef(refB, refValue as T);

      if (
        refValue === null ||
        (cleanupA === undefined && cleanupB === undefined)
      ) {
        return undefined;
      }

      return () => {
        try {
          if (cleanupA) {
            cleanupA();
          } else {
            setRef(refA, null as T);
          }
        } finally {
          if (cleanupB) {
            cleanupB();
          } else {
            setRef(refB, null as T);
          }
        }
      };
    };
  }, [refA, refB]);
}
