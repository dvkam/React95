import {
  bootstrapApplication,
  provideClientHydration
} from '@angular/platform-browser';

import { Editor } from './app.js';

await bootstrapApplication(Editor, { providers: [provideClientHydration()] });
