import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { createAngularTabs } from 'kit95/tabs/angular';

import { departments } from './departments.js';

@Component({
  selector: 'main',
  templateUrl: './angular.component.html'
})
class Store {
  readonly tabs = createAngularTabs({
    items: departments,
    defaultValue: 'shoes',
    styled: true
  });
}

export function mountStore() {
  return bootstrapApplication(Store);
}
