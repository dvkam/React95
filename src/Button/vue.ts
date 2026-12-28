import { vueControl } from '../common/adapters/vue';
import { mountButton } from './dom';

export type { ButtonOptions } from './dom';
export const Button = /* @__PURE__ */ vueControl('Button', mountButton, true);
