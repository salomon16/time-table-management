import { Injectable, signal } from '@angular/core';

interface Notification {
  id: number;
  texte: string;
  erreur: boolean;
}

@Injectable({ providedIn: 'root' })
export class Notifications {
  private suivant = 0;
  readonly liste = signal<Notification[]>([]);

  succes(texte: string) {
    this.ajouter(texte, false, 3500);
  }

  erreur(texte: string) {
    this.ajouter(texte, true, 9000);
  }

  fermer(id: number) {
    this.liste.update((l) => l.filter((n) => n.id !== id));
  }

  private ajouter(texte: string, erreur: boolean, duree: number) {
    const id = this.suivant++;
    this.liste.update((l) => [...l.slice(-1), { id, texte, erreur }]);
    setTimeout(() => this.fermer(id), duree);
  }
}
