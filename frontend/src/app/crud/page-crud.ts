import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Auth } from '../core/auth';
import { lectureApi } from '../core/liste';
import { Notifications } from '../core/notifications';
import { telechargerCsv } from './csv';
import { FormulaireCrud } from './formulaire-crud';
import { ImportEnseignants } from './import-enseignants';
import { Ligne, Ressource } from './ressources';

@Component({
  selector: 'app-page-crud',
  imports: [FormulaireCrud, ImportEnseignants, RouterLink],
  template: `
    <div class="entete">
      <h1>{{ ressource().titre }}</h1>
      <div class="actions sans-impression">
        <input
          type="search"
          placeholder="Rechercher"
          aria-label="Rechercher"
          [value]="recherche()"
          (input)="recherche.set($any($event.target).value)"
        />
        @if (ressource().importFictif && auth.admin()) {
          <button type="button" (click)="importFictif.ouvrir()">Importer</button>
          <app-import-enseignants #importFictif (importe)="lignes.reload()" />
        }
        <button type="button" (click)="exporter()">Exporter (Excel)</button>
        <button type="button" (click)="imprimer()">Imprimer / PDF</button>
        <button type="button" class="principal" (click)="formulaire.ouvrir(null)">Ajouter</button>
      </div>
    </div>

    <div class="carte tableau">
      <table>
        <thead>
          <tr>
            @for (c of ressource().colonnes; track c[0]) {
              <th>{{ c[1] }}</th>
            }
            <th class="sans-impression"><span class="masque">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          @for (l of visibles(); track l.id) {
            <tr>
              @for (c of ressource().colonnes; track c[0]) {
                <td>{{ texte(l[c[0]]) }}</td>
              }
              <td class="boutons sans-impression">
                @if (ressource().detail) {
                  <a [routerLink]="[l.id]">Consulter</a>
                }
                <button type="button" class="lien" (click)="formulaire.ouvrir(l)">Modifier</button>
                <button type="button" class="lien danger" (click)="supprimer(l)">Supprimer</button>
              </td>
            </tr>
          } @empty {
            <tr>
              <td class="discret" [attr.colspan]="ressource().colonnes.length + 1">
                @if (lignes.isLoading()) {
                  Chargement…
                } @else if (recherche()) {
                  Aucun résultat pour « {{ recherche() }} ».
                } @else {
                  Rien pour le moment. Utilisez « Ajouter » pour commencer.
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
    <app-formulaire-crud
      #formulaire
      [ressource]="ressource()"
      (enregistre)="apresEnregistrement()"
    />
  `,
})
export class PageCrud {
  /** Fournie par les données de la route. */
  readonly ressource = input.required<Ressource>();

  protected readonly auth = inject(Auth);
  private readonly http = inject(HttpClient);
  private readonly notifications = inject(Notifications);
  protected readonly recherche = signal('');
  protected readonly lignes = lectureApi<Ligne[]>(() => `/api/${this.ressource().chemin}`, []);

  protected readonly visibles = computed(() => {
    const mots = normaliser(this.recherche()).split(/\s+/).filter(Boolean);
    return this.lignes.value().filter((l) => {
      const contenu = normaliser(
        this.ressource()
          .colonnes.map(([cle]) => this.texte(l[cle]))
          .join(' '),
      );
      return mots.every((m) => contenu.includes(m));
    });
  });

  protected texte(valeur: unknown): string {
    if (typeof valeur === 'boolean') {
      return valeur ? 'Oui' : 'Non';
    }
    return Array.isArray(valeur) ? valeur.join(', ') : `${valeur ?? ''}`;
  }

  protected apresEnregistrement() {
    this.notifications.succes('Enregistré.');
    this.lignes.reload();
  }

  protected async supprimer(ligne: Ligne) {
    const [cle] = this.ressource().colonnes[0];
    if (!confirm(`Supprimer « ${this.texte(ligne[cle])} » ?`)) {
      return;
    }
    try {
      await firstValueFrom(this.http.delete(`/api/${this.ressource().chemin}/${ligne.id}`));
      this.notifications.succes('Supprimé.');
      this.lignes.reload();
    } catch {
      // Message déjà affiché par l'intercepteur.
    }
  }

  protected exporter() {
    const { chemin, colonnes } = this.ressource();
    telechargerCsv(chemin, [
      colonnes.map(([, libelle]) => libelle),
      ...this.visibles().map((l) => colonnes.map(([cle]) => this.texte(l[cle]))),
    ]);
  }

  protected imprimer() {
    window.print();
  }
}

const normaliser = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
