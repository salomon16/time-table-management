import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltip } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Confirmation } from '../core/confirmation';
import { lectureApi } from '../core/liste';
import { Emploi } from '../core/modeles';
import { Notifications } from '../core/notifications';
import { FormulaireEmploi } from './formulaire-emploi';

@Component({
  selector: 'app-liste-emplois',
  imports: [
    DatePipe,
    MatButton,
    MatIcon,
    MatIconButton,
    MatProgressBar,
    MatTableModule,
    MatTooltip,
    RouterLink,
  ],
  template: `
    <div class="entete">
      <h1>Emplois du temps</h1>
      <button matButton="filled" (click)="ouvrir(null)">
        <mat-icon>add</mat-icon> Créer un emploi du temps
      </button>
    </div>
    <div class="panneau">
      @if (emplois.isLoading()) {
        <mat-progress-bar mode="indeterminate" />
      }
      <div class="defilement">
        <table mat-table [dataSource]="emplois.value()">
          <ng-container matColumnDef="groupe">
            <th mat-header-cell *matHeaderCellDef>Groupe</th>
            <td mat-cell *matCellDef="let e">
              <a [routerLink]="[e.id]">{{ e.groupe }}</a>
            </td>
          </ng-container>
          <ng-container matColumnDef="parcours">
            <th mat-header-cell *matHeaderCellDef>Parcours</th>
            <td mat-cell *matCellDef="let e">{{ e.parcours }}</td>
          </ng-container>
          <ng-container matColumnDef="annee">
            <th mat-header-cell *matHeaderCellDef>Année</th>
            <td mat-cell *matCellDef="let e">{{ e.annee }}</td>
          </ng-container>
          <ng-container matColumnDef="semestre">
            <th mat-header-cell *matHeaderCellDef>Semestre</th>
            <td mat-cell *matCellDef="let e">{{ e.semestre }}</td>
          </ng-container>
          <ng-container matColumnDef="periode">
            <th mat-header-cell *matHeaderCellDef>Période</th>
            <td mat-cell *matCellDef="let e">
              {{ e.dateDebut | date: 'shortDate' }} – {{ e.dateFin | date: 'shortDate' }}
            </td>
          </ng-container>
          <ng-container matColumnDef="actions" stickyEnd>
            <th mat-header-cell *matHeaderCellDef><span class="masque">Actions</span></th>
            <td mat-cell *matCellDef="let e">
              <a
                matIconButton
                matTooltip="Ouvrir la grille"
                aria-label="Ouvrir la grille"
                [routerLink]="[e.id]"
              >
                <mat-icon>calendar_view_week</mat-icon>
              </a>
              <button matIconButton matTooltip="Modifier" aria-label="Modifier" (click)="ouvrir(e)">
                <mat-icon>edit</mat-icon>
              </button>
              <button
                matIconButton
                matTooltip="Supprimer"
                aria-label="Supprimer"
                (click)="supprimer(e)"
              >
                <mat-icon>delete</mat-icon>
              </button>
            </td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="colonnes"></tr>
          <tr mat-row *matRowDef="let e; columns: colonnes"></tr>
          <tr *matNoDataRow>
            <td class="vide" [attr.colspan]="colonnes.length">
              @if (emplois.isLoading()) {
                Chargement…
              } @else {
                Aucun emploi du temps. Créez d'abord les groupes, les horaires et les plans d'étude,
                puis cliquez sur « Créer un emploi du temps ».
              }
            </td>
          </tr>
        </table>
      </div>
    </div>
  `,
})
export class ListeEmplois {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly dialogue = inject(MatDialog);
  private readonly confirmation = inject(Confirmation);
  private readonly notifications = inject(Notifications);
  protected readonly colonnes = ['groupe', 'parcours', 'annee', 'semestre', 'periode', 'actions'];
  protected readonly emplois = lectureApi<Emploi[]>(() => '/api/emplois', []);

  protected async ouvrir(emploi: Emploi | null) {
    const fenetre = this.dialogue.open<FormulaireEmploi, Emploi | null, Emploi>(FormulaireEmploi, {
      data: emploi,
      width: '40rem',
      maxWidth: '95vw',
    });
    const resultat = await firstValueFrom(fenetre.afterClosed());
    if (resultat) {
      await this.router.navigate(['/emplois', resultat.id]);
    }
  }

  protected async supprimer(emploi: Emploi) {
    const message = `Supprimer l'emploi du temps de « ${emploi.groupe} » et toutes ses séances ?`;
    if (!(await this.confirmation.supprimer(message))) {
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
