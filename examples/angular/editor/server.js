import '@angular/compiler';
import { enableProdMode } from '@angular/core';
import {
  bootstrapApplication,
  provideClientHydration
} from '@angular/platform-browser';
import {
  provideServerRendering,
  renderApplication
} from '@angular/platform-server';

import { Editor } from '../dist/editor-server/angular/editor/app.js';

export function render(document) {
  enableProdMode();
  return renderApplication(
    context =>
      bootstrapApplication(
        Editor,
        {
          providers: [provideServerRendering(), provideClientHydration()]
        },
        context
      ),
    { document, url: 'http://localhost/', allowedHosts: ['localhost'] }
  );
}
