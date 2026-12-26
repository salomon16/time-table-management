import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({ providedIn: 'root' })
export class Notifications {
  private readonly barre = inject(MatSnackBar);

  succes(texte: string) {
    this.barre.open(texte, undefined, { duration: 3500, verticalPosition: 'top' });
  }

  erreur(texte: string) {
    this.barre.open(texte, 'Fermer', {
      duration: 9000,
      verticalPosition: 'top',
      panelClass: 'erreur',
      politeness: 'assertive',
    });
  }
}
