import {
  Component,
  afterRenderEffect,
  computed,
  ElementRef,
  inject,
  signal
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
    <button class="kit95-button" type="button" id="toggle">
      {{ visible() ? 'Hide controls' : 'Show controls' }}
    </button>
    <section [hidden]="!visible()">
      <h2>Files</h2>
      <div id="filters"></div>
      <p class="files">{{ filenames() }}</p>
      <h2>Pinned preview of ticket.svg</h2>
      <div id="preview"></div>
      <h2>People</h2>
      <div id="presence"></div>
      <div id="tokens"></div>
      <h2>Print settings</h2>
      <div id="settings"></div>
      <form class="copies" method="dialog">
        <label for="copies">Copies</label>
        <div id="quantity"></div>
        <button type="reset" class="kit95-button">Reset</button>
      </form>
    </section>
  `
})
class Artwork {
  readonly visible = signal(true);
  readonly owner = signal('Me');
  readonly filenames = computed(() => fileNames(this.owner()));

  constructor() {
    const root = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect(onCleanup => {
      const button = root.querySelector('#toggle');
      if (!button) return;
      const toggle = () => this.visible.update(value => !value);
      button.addEventListener('click', toggle);
      onCleanup(() => button.removeEventListener('click', toggle));
    });
    // Returning undefined releases each control while the section is hidden.
    const host = (id: string) =>
      computed(() => {
        if (!this.visible()) return;
        const element = root.querySelector<HTMLElement>('#' + id);
        return element ? new ElementRef(element) : undefined;
      });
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
