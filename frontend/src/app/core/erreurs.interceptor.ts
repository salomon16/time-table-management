import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { Auth } from './auth';
import { Notifications } from './notifications';

/** Affiche les erreurs de l'API et renvoie à la connexion quand la session a expiré. */
export const erreursInterceptor: HttpInterceptorFn = (requete, suite) => {
  const notifications = inject(Notifications);
  const router = inject(Router);
  const auth = inject(Auth);
  const dialogue = inject(MatDialog);
  if (requete.url.startsWith('/api/auth/')) {
    return suite(requete); // traité par Auth et l'écran de connexion
  }
  return suite(requete).pipe(
    tap({
      error: (e: HttpErrorResponse) => {
        if (e.status === 401) {
          auth.profil.set(null);
          dialogue.closeAll();
          notifications.erreur('Votre session a expiré, reconnectez-vous.');
          void router.navigate(['/connexion'], { queryParams: { retour: router.url } });
        } else if (e.status === 0 || e.status === 504) {
          notifications.erreur('Le serveur est injoignable.');
        } else {
          notifications.erreur(e.error?.detail ?? "L'opération a échoué.");
        }
      },
    }),
  );
};
