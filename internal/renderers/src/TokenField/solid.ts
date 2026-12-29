import { solidControl } from '../common/adapters/solid';
import { mountTokenField } from './dom';

export type { PersonRef, TokenFieldOptions } from './dom';
export const createTokenField = /* @__PURE__ */ solidControl(mountTokenField);
