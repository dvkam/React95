import {
  Component,
  type ElementRef,
  computed,
  signal,
  viewChild
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { connectFilterBar } from 'kit95/filter-bar/angular';
import { connectVersionCompare } from 'kit95/version-compare/angular';

import { fileFilters, fileNames, revisions } from '../../shared/artwork';

@Component({
  selector: 'app-root',
  template: `
    <button
      class="kit95-button"
      type="button"
      (click)="visible.set(!visible())"
    >
      {{ visible() ? 'Hide controls' : 'Show controls' }}
    </button>
    @if (visible()) {
      <section>
        <h2>Files</h2>
        <div #filters></div>
        <p class="files">{{ filenames() }}</p>
        <h2>Pinned preview of ticket.svg</h2>
        <div #preview></div>
      </section>
    }
  `
})
class Artwork {
  readonly visible = signal(true);
  readonly owner = signal('Me');
  readonly reveal = signal(50);
  readonly filenames = computed(() => fileNames(this.owner()));
  readonly filters = viewChild<ElementRef<HTMLElement>>('filters');
  readonly preview = viewChild<ElementRef<HTMLElement>>('preview');

  constructor() {
    connectFilterBar(this.filters, () =>
      fileFilters(this.owner(), next => this.owner.set(next))
    );
    connectVersionCompare(this.preview, () => ({
      ...revisions,
      reveal: this.reveal(),
      onRevealChange: next => this.reveal.set(next)
    }));
  }
}

void bootstrapApplication(Artwork);
