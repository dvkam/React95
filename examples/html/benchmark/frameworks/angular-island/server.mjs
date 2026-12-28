import { pathToFileURL } from 'node:url';

import '@angular/compiler';
import { enableProdMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  provideServerRendering,
  renderApplication
} from '@angular/platform-server';

enableProdMode();
const { Departments, hydration } = await import(pathToFileURL(process.argv[2]));
const html = await renderApplication(
  context =>
    bootstrapApplication(
      Departments,
      { providers: [provideServerRendering(), hydration] },
      context
    ),
  { document: '<body><div data-departments inert></div></body>' }
);
process.stdout.write(html);
