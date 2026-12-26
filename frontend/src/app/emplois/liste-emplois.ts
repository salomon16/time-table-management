import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { lectureApi } from '../core/liste';
import { Emploi } from '../core/modeles';
import { Notifications } from '../core/notifications';
import { FormulaireEmploi } from './formulaire-emploi';

@Component({
  selector: 'app-liste-emplois',
  imports: [DatePipe, FormulaireEmploi, RouterLink],
  template: `
    <div class="entete">
      <h1>Emplois du temps</h1>
      <button type="button" class="principal" (click)="formulaire.ouvrir(null)">
        Créer un emploi du temps
      </button>
    </div>
    <div class="carte tableau">
      <table>
        <thead>
          <tr>
            <th>Groupe</th>
            <th>Parcours</th>
            <th>Année</th>
            <th>Semestre</th>
            <th>Période</th>
            <th><span class="masque">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          @for (e of emplois.value(); track e.id) {
            <tr>
              <td>
                <a [routerLink]="[e.id]">{{ e.groupe }}</a>
              </td>
              <td>{{ e.parcours }}</td>
              <td>{{ e.annee }}</td>
              <td>{{ e.semestre }}</td>
              <td>{{ e.dateDebut | date: 'shortDate' }} – {{ e.dateFin | date: 'shortDate' }}</td>
              <td class="boutons">
                <a [routerLink]="[e.id]">Ouvrir la grille</a>
                <button type="button" class="lien" (click)="formulaire.ouvrir(e)">Modifier</button>
                <button type="button" class="lien danger" (click)="supprimer(e)">Supprimer</button>
              </td>
            </tr>
          } @empty {
            <tr>
              <td colspan="6" class="discret">
                @if (emplois.isLoading()) {
                  Chargement…
                } @else {
                  Aucun emploi du temps. Créez d'abord les groupes, les horaires et les plans
                  d'étude, puis cliquez sur « Créer un emploi du temps ».
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
    <app-formulaire-emploi #formulaire (enregistre)="ouvrir($event)" />
  `,
})
export class ListeEmplois {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly notifications = inject(Notifications);
  protected readonly emplois = lectureApi<Emploi[]>(() => '/api/emplois', []);

  protected ouvrir(emploi: Emploi) {
    void this.router.navigate(['/emplois', emploi.id]);
  }

  protected async supprimer(emploi: Emploi) {
    if (!confirm(`Supprimer l'emploi du temps de « ${emploi.groupe} » et toutes ses séances ?`)) {
      return;
    }
    try {
      await firstValueFrom(this.http.delete(`/api/emplois/${emploi.id}`));
      this.notifications.succes('Emploi du temps supprimé.');
      this.emplois.reload();
    } catch {
      // Message déjà affiché par l'intercepteur.
    }
  }
}
