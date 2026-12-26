import { HttpClient } from '@angular/common/http';
import { ChangeDetectorRef, Component, computed, inject, input, signal } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator } from '@angular/material/paginator';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatTooltip } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Auth } from '../core/auth';
import { Confirmation } from '../core/confirmation';
import { lectureApi } from '../core/liste';
import { Notifications } from '../core/notifications';
import { telechargerCsv } from './csv';
import { DonneesFormulaire, FormulaireCrud } from './formulaire-crud';
import { ImportEnseignants } from './import-enseignants';
import { Ligne, Ressource } from './ressources';

@Component({
  selector: 'app-page-crud',
  imports: [
    MatButton,
    MatFormFieldModule,
    MatIcon,
    MatIconButton,
    MatInput,
    MatMenuModule,
    MatPaginator,
    MatProgressBar,
    MatSortModule,
    MatTableModule,
    MatTooltip,
    RouterLink,
  ],
  host: {
    // L'impression porte sur toutes les lignes, pas seulement la page affichée.
    '(window:beforeprint)': 'preparerImpression(true)',
    '(window:afterprint)': 'preparerImpression(false)',
  },
  template: `
    <div class="entete">
      <h1>{{ ressource().titre }}</h1>
      <div class="actions sans-impression">
        <mat-form-field class="recherche">
          <mat-icon matPrefix>search</mat-icon>
          <input
            matInput
            type="search"
            placeholder="Rechercher"
            aria-label="Rechercher"
            [value]="recherche()"
            (input)="rechercher($any($event.target).value)"
          />
        </mat-form-field>
        <button matIconButton aria-label="Autres actions" [matMenuTriggerFor]="autres">
          <mat-icon>more_vert</mat-icon>
        </button>
        <mat-menu #autres>
          <button mat-menu-item (click)="exporter()">
            <mat-icon>download</mat-icon> Exporter (Excel)
          </button>
          <button mat-menu-item (click)="imprimer()">
            <mat-icon>print</mat-icon> Imprimer / PDF
          </button>
          @if (ressource().importFictif && auth.admin()) {
            <button mat-menu-item (click)="importer()">
              <mat-icon>cloud_download</mat-icon> Importer des enseignants fictifs
            </button>
          }
        </mat-menu>
        <button matButton="filled" (click)="ouvrir(null)"><mat-icon>add</mat-icon> Ajouter</button>
      </div>
    </div>

    <div class="panneau">
      @if (lignes.isLoading()) {
        <mat-progress-bar mode="indeterminate" />
      }
      <div class="defilement">
        <table mat-table matSort [dataSource]="visibles()" (matSortChange)="trier($event)">
          @for (c of ressource().colonnes; track c[0]) {
            <ng-container [matColumnDef]="c[0]">
              <th mat-header-cell mat-sort-header *matHeaderCellDef>{{ c[1] }}</th>
              <td mat-cell *matCellDef="let l">{{ texte(l[c[0]]) }}</td>
            </ng-container>
          }
          <ng-container matColumnDef="actions" stickyEnd>
            <th mat-header-cell class="sans-impression" *matHeaderCellDef>
              <span class="masque">Actions</span>
            </th>
            <td mat-cell class="sans-impression" *matCellDef="let l">
              @if (ressource().detail) {
                <a
                  matIconButton
                  matTooltip="Consulter"
                  aria-label="Consulter"
                  [routerLink]="[l.id]"
                >
                  <mat-icon>visibility</mat-icon>
                </a>
              }
              <button matIconButton matTooltip="Modifier" aria-label="Modifier" (click)="ouvrir(l)">
                <mat-icon>edit</mat-icon>
              </button>
              <button
                matIconButton
                matTooltip="Supprimer"
                aria-label="Supprimer"
                (click)="supprimer(l)"
              >
                <mat-icon>delete</mat-icon>
              </button>
            </td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="colonnes()"></tr>
          <tr mat-row *matRowDef="let l; columns: colonnes()"></tr>
          <tr *matNoDataRow>
            <td class="vide" [attr.colspan]="colonnes().length">
              @if (lignes.isLoading()) {
                Chargement…
              } @else if (recherche()) {
                Aucun résultat pour « {{ recherche() }} ».
              } @else {
                Rien pour le moment. Utilisez « Ajouter » pour commencer.
              }
            </td>
          </tr>
        </table>
      </div>
      <mat-paginator
        class="sans-impression"
        [length]="filtrees().length"
        [pageIndex]="page()"
        [pageSize]="taille()"
        [pageSizeOptions]="[10, 25, 50, 100]"
        (page)="page.set($event.pageIndex); taille.set($event.pageSize)"
      />
    </div>
  `,
  styles: `
    .recherche {
      width: 16rem;
    }
    mat-paginator {
      background: transparent;
    }
  `,
})
export class PageCrud {
  /** Fournie par les données de la route. */
  readonly ressource = input.required<Ressource>();

  protected readonly auth = inject(Auth);
  private readonly http = inject(HttpClient);
  private readonly dialogue = inject(MatDialog);
  private readonly confirmation = inject(Confirmation);
  private readonly notifications = inject(Notifications);
  private readonly vue = inject(ChangeDetectorRef);

  protected readonly recherche = signal('');
  protected readonly page = signal(0);
  protected readonly taille = signal(10);
  private readonly tri = signal<Sort>({ active: '', direction: '' });
  private readonly impression = signal(false);
  protected readonly lignes = lectureApi<Ligne[]>(() => `/api/${this.ressource().chemin}`, []);
  protected readonly colonnes = computed(() => [
    ...this.ressource().colonnes.map(([cle]) => cle),
    'actions',
  ]);

  protected readonly filtrees = computed(() => {
    const mots = normaliser(this.recherche()).split(/\s+/).filter(Boolean);
    const lignes = this.lignes.value().filter((l) => {
      const contenu = normaliser(
        this.ressource()
          .colonnes.map(([cle]) => this.texte(l[cle]))
          .join(' '),
      );
      return mots.every((m) => contenu.includes(m));
    });
    const { active, direction } = this.tri();
    if (!direction) {
      return lignes; // ordre du serveur
    }
    const sens = direction === 'asc' ? 1 : -1;
    return lignes.sort(
      (a, b) =>
        sens * this.texte(a[active]).localeCompare(this.texte(b[active]), 'fr', { numeric: true }),
    );
  });

  protected readonly visibles = computed(() => {
    const debut = this.page() * this.taille();
    return this.impression()
      ? this.filtrees()
      : this.filtrees().slice(debut, debut + this.taille());
  });

  protected texte(valeur: unknown): string {
    if (typeof valeur === 'boolean') {
      return valeur ? 'Oui' : 'Non';
    }
    return Array.isArray(valeur) ? valeur.join(', ') : `${valeur ?? ''}`;
  }

  protected rechercher(texte: string) {
    this.recherche.set(texte);
    this.page.set(0);
  }

  protected trier(tri: Sort) {
    this.tri.set(tri);
    this.page.set(0);
  }

  protected async ouvrir(ligne: Ligne | null) {
    const data: DonneesFormulaire = { ressource: this.ressource(), ligne };
    const fenetre = this.dialogue.open(FormulaireCrud, { data, width: '46rem', maxWidth: '95vw' });
    if (await firstValueFrom(fenetre.afterClosed())) {
      this.notifications.succes('Enregistré.');
      this.lignes.reload();
    }
  }

  protected async importer() {
    const fenetre = this.dialogue.open(ImportEnseignants, { width: '36rem', maxWidth: '95vw' });
    if (await firstValueFrom(fenetre.afterClosed())) {
      this.lignes.reload();
    }
  }

  protected async supprimer(ligne: Ligne) {
    const [cle] = this.ressource().colonnes[0];
    if (!(await this.confirmation.supprimer(`Supprimer « ${this.texte(ligne[cle])} » ?`))) {
      return;
    }
    try {
      await firstValueFrom(this.http.delete(`/api/${this.ressource().chemin}/${ligne.id}`));
      this.notifications.succes('Supprimé.');
      if (this.visibles().length === 1 && this.page() > 0) {
        this.page.update((p) => p - 1);
      }
      this.lignes.reload();
    } catch {
      // Message déjà affiché par l'intercepteur.
    }
  }

  protected exporter() {
    const { chemin, colonnes } = this.ressource();
    telechargerCsv(chemin, [
      colonnes.map(([, libelle]) => libelle),
      ...this.filtrees().map((l) => colonnes.map(([cle]) => this.texte(l[cle]))),
    ]);
  }

  protected imprimer() {
    window.print();
  }

  protected preparerImpression(active: boolean) {
    this.impression.set(active);
    this.vue.detectChanges(); // le navigateur capture la page juste après l'évènement
  }
}

const normaliser = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
