import {
  afterRenderEffect,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  provideAppInitializer,
  signal
} from '@angular/core';
import { createApplication } from '@angular/platform-browser';
import { connectFilterBar } from 'kit95/filter-bar/angular';
import { mountNativeNumberInput } from 'kit95/number-input/dom';
import { connectPresenceGroup } from 'kit95/presence-group/angular';
import { connectTabs } from 'kit95/tabs/angular';
import { connectTokenField } from 'kit95/token-field/angular';
import { connectVersionCompare } from 'kit95/version-compare/angular';

import { fileFilters, fileNames, revisions } from '../../shared/artwork';
import { type Person, roster, search } from '../../shared/people';
import { copies, printSettings } from '../../shared/print';

// The HTML supplies the hosts. The Angular app owns the effects and cleanup.
function artwork() {
  function required(selector: string, parent: ParentNode = document) {
    const element = parent.querySelector<HTMLElement>(selector);
    if (!element) throw new Error('Missing ' + selector);
    return element;
  }
  const root = required('app-root');
  const button = required('#toggle', root);
  const section = required('section', root);
  const files = required('.files', root);
  const visible = signal(true);
  const owner = signal('Me');

  const toggle = () => visible.update(value => !value);
  button.addEventListener('click', toggle);
  inject(DestroyRef).onDestroy(() =>
    button.removeEventListener('click', toggle)
  );

  afterRenderEffect(() => {
    root.hidden = false;
    section.hidden = !visible();
    button.textContent = visible() ? 'Hide controls' : 'Show controls';
  });
  afterRenderEffect(() => {
    files.textContent = fileNames(owner());
  });

  // Returning undefined releases each control while the section is hidden.
  function host(id: string) {
    const ref = new ElementRef(required('#' + id, root));
    return computed(() => (visible() ? ref : undefined));
  }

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
    fileFilters(owner(), next => owner.set(next))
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

void createApplication({ providers: [provideAppInitializer(artwork)] });
