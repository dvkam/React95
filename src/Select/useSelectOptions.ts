import { useMemo } from 'react';

import type { SelectOption } from './core';

export function useSelectOptions<T>(
  options: (SelectOption<T> | null | undefined)[] | undefined
) {
  return useMemo(
    () => options?.filter(option => option != null) ?? [],
    [options]
  );
}
