import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  signal
} from '@angular/core';
import { enhanceTabs } from 'kit95/tabs/enhance';

import { connectEditor, documents } from '../../shared/editor.js';

@Component({ selector: 'main', templateUrl: './app.html' })
export class Editor {
  readonly files = signal(documents);
  readonly edited = signal('');

  constructor() {
    const host = inject(ElementRef<HTMLElement>).nativeElement;
    const injector = inject(Injector);
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const form = host.querySelector('form');
      if (!form) throw new Error('Missing editor form.');
      const disconnect = connectEditor(
        form,
        enhanceTabs,
        () => this.files.update(files => files.toReversed()),
        commit => afterNextRender(commit, { injector })
      );
      destroy.onDestroy(disconnect);
    });
  }
}
