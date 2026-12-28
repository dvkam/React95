import { useMemo } from 'react';

import type { SelectOption } from './core';
import { selectOptions } from './options';

export function useSelectOptions<T>(
  options: (SelectOption<T> | null | undefined)[] | undefined
) {
  return useMemo(() => selectOptions(options), [options]);
}
