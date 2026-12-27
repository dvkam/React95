import {
  Component,
  type ElementRef,
  computed,
  signal,
  viewChild
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { connectFilterBar } from 'kit95/filter-bar/angular';
import { connectNumberInput } from 'kit95/number-input/angular';
import { connectPresenceGroup } from 'kit95/presence-group/angular';
import { connectTabs } from 'kit95/tabs/angular';
import { connectTokenField } from 'kit95/token-field/angular';
import { connectVersionCompare } from 'kit95/version-compare/angular';

import { fileFilters, fileNames, revisions } from '../../shared/artwork';
import { type Person, roster, search } from '../../shared/people';
import { copies, printSettings } from '../../shared/print';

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
        <h2>People</h2>
        <div #presence></div>
        <div #tokens></div>
        <h2>Print settings</h2>
        <div #settings></div>
        <form class="copies" method="dialog">
          <label for="copies">Copies</label>
          <div #quantity></div>
          <button type="reset" class="kit95-button">Reset</button>
        </form>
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

  readonly alone = signal(false);
  readonly people = signal<Person[]>([]);
  readonly query = signal('');
  readonly presence = viewChild<ElementRef<HTMLElement>>('presence');
  readonly tokens = viewChild<ElementRef<HTMLElement>>('tokens');

  readonly tab = signal('general');
  readonly settings = viewChild<ElementRef<HTMLElement>>('settings');

  readonly quantity = viewChild<ElementRef<HTMLElement>>('quantity');

  constructor() {
    connectNumberInput(this.quantity, () => copies);
    connectTabs(this.settings, () =>
      printSettings(this.tab(), next => this.tab.set(next))
    );
    connectFilterBar(this.filters, () =>
      fileFilters(this.owner(), next => this.owner.set(next))
    );
    connectVersionCompare(this.preview, () => ({
      ...revisions,
      reveal: this.reveal(),
      onRevealChange: next => this.reveal.set(next)
    }));
    connectPresenceGroup(this.presence, () =>
      roster(this.alone(), next => this.alone.set(next))
    );
    connectTokenField(this.tokens, () => ({
      value: this.people(),
      query: this.query(),
      suggestions: search(this.query()),
      onChange: next => this.people.set(next),
      onQueryChange: next => this.query.set(next)
    }));
  }
}

void bootstrapApplication(Artwork);
