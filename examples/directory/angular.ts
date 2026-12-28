import {
  Component,
  ElementRef,
  inject,
  signal,
  DestroyRef
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  connectTokenField,
  type TokenFieldOptions
} from 'kit95/token-field/angular';

import { createDirectory } from './field';

@Component({ selector: 'app-root', template: '' })
class Invite {
  constructor() {
    const directory = createDirectory(next => options.set(next));
    const options = signal<TokenFieldOptions>(directory.initial);
    inject(DestroyRef).onDestroy(directory.destroy);
    const host = inject<ElementRef<HTMLElement>>(ElementRef);
    connectTokenField(signal(host), () => options());
  }
}
void bootstrapApplication(Invite);
