import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import localeFr from '@angular/common/locales/fr';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { erreursInterceptor } from './core/erreurs.interceptor';

registerLocaleData(localeFr);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    // Le jeton CSRF (cookie XSRF-TOKEN) est renvoyé automatiquement par HttpClient.
    provideHttpClient(withInterceptors([erreursInterceptor])),
    { provide: LOCALE_ID, useValue: 'fr' },
  ],
};
