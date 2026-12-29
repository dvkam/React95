import '@angular/compiler';
import { ElementRef, provideAppInitializer, signal } from '@angular/core';
import { createApplication } from '@angular/platform-browser';
import { connectButton } from 'kit95/button/angular';
import { connectNumberInput } from 'kit95/number-input/angular';
import { connectSelectNative } from 'kit95/select/angular';
import { connectTabs } from 'kit95/tabs/angular';
import { connectTextInput } from 'kit95/text-input/angular';
import { connectWindow } from 'kit95/window/angular';

import { caption, copies, host, paper, submit, tabs, title } from './settings';

export async function mount(form: HTMLFormElement) {
  const target = () => signal(new ElementRef(host(form)));
  function setup() {
    const value = signal('general');
    connectWindow(target(), () => caption);
    connectTabs(target(), () => tabs(value(), next => value.set(next)));
    connectTextInput(target(), () => ({ ...title, ariaLabel: 'Title' }));
    connectNumberInput(target(), () => ({ ...copies, ariaLabel: 'Copies' }));
    connectSelectNative(target(), () => ({ ...paper, ariaLabel: 'Paper' }));
    connectButton(target(), () => submit(value()));
  }
  const app = await createApplication({
    providers: [provideAppInitializer(setup)]
  });
  return () => app.destroy();
}
