import { Injectable, signal } from '@angular/core';

const CLE = 'edt-theme';

/** Thème clair ou sombre : celui du système, sauf si l'utilisateur en a choisi un. */
@Injectable({ providedIn: 'root' })
export class Theme {
  readonly sombre = signal(
    (localStorage.getItem(CLE) ??
      (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark',
  );

  constructor() {
    if (localStorage.getItem(CLE)) {
      this.appliquer();
    }
  }

  basculer() {
    this.sombre.update((s) => !s);
    localStorage.setItem(CLE, this.sombre() ? 'dark' : 'light');
    this.appliquer();
  }

  private appliquer() {
    document.documentElement.style.colorScheme = this.sombre() ? 'dark' : 'light';
  }
}
