import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Departments from './Departments.vue';

export function renderDepartments() {
  return renderToString(createSSRApp(Departments));
}
