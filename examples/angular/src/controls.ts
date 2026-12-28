import {
  Component,
  afterRenderEffect,
  type ElementRef,
  computed,
  signal,
  viewChildren
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { connectFilterBar } from 'kit95/filter-bar/angular';
import { mountNativeNumberInput } from 'kit95/number-input/dom';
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
        <div #control id="filters"></div>
        <p class="files">{{ filenames() }}</p>
        <h2>Pinned preview of ticket.svg</h2>
        <div #control id="preview"></div>
        <h2>People</h2>
        <div #control id="presence"></div>
        <div #control id="tokens"></div>
        <h2>Print settings</h2>
        <div #control id="settings"></div>
        <form class="copies" method="dialog">
          <label for="copies">Copies</label>
          <div #control id="quantity"></div>
          <button type="reset" class="kit95-button">Reset</button>
        </form>
      </section>
    }
  `
})
class Artwork {
  readonly visible = signal(true);
  readonly owner = signal('Me');
  readonly filenames = computed(() => fileNames(this.owner()));

  readonly hosts = viewChildren<ElementRef<HTMLElement>>('control');
  constructor() {
    const host = (id: string) =>
      computed(() => this.hosts().find(ref => ref.nativeElement.id === id));
    const reveal = signal(50);
    const alone = signal(false);
    const people = signal<Person[]>([]);
    const query = signal('');
    const tab = signal('general');

    const quantity = host('quantity');
    afterRenderEffect(onCleanup => {
      const field = quantity()?.nativeElement;
      if (field) onCleanup(mountNativeNumberInput(field, copies).destroy);
    });
    connectTabs(host('settings'), () =>
      printSettings(tab(), next => tab.set(next))
    );
    connectFilterBar(host('filters'), () =>
      fileFilters(this.owner(), next => this.owner.set(next))
    );
    connectVersionCompare(host('preview'), () => ({
      ...revisions,
      reveal: reveal(),
      onRevealChange: next => reveal.set(next)
    }));
    connectPresenceGroup(host('presence'), () =>
      roster(alone(), next => alone.set(next))
    );
    connectTokenField(host('tokens'), () => ({
      value: people(),
      query: query(),
      suggestions: search(query()),
      onChange: next => people.set(next),
      onQueryChange: next => query.set(next)
    }));
  }
}

void bootstrapApplication(Artwork);
