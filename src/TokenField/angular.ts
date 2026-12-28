import { angularEventControl } from '../common/adapters/angular';
import { mountTokenField } from './dom';

export type { PersonRef, TokenFieldOptions } from './dom';
export const connectTokenField = /* @__PURE__ */ angularEventControl(
  mountTokenField,
  (current, refresh) => ({
    ...current,
    onQueryChange(query) {
      current.onQueryChange(query);
      refresh();
    }
  })
);
