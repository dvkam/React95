import { render } from 'svelte/server';

import Departments from './Departments.svelte';

export function renderDepartments() {
  return render(Departments).body;
}
