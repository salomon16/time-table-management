import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatCheckbox } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { firstValueFrom } from 'rxjs';
import { lectureApi } from '../core/liste';
import { Creneau, CreneauJour, JOURS, Jour, Matiere, libelleJour } from '../core/modeles';
import { Notifications } from '../core/notifications';

interface Enseignant {
  id: number;
  nom: string;
  prenom: string;
}

interface Voeu {
  matiereId: number;
  affecte: boolean;
}

const cle = (jour: Jour, creneauId: number) => `${jour}/${creneauId}`;

@Component({
  selector: 'app-souhaits',
  imports: [MatButton, MatCheckbox, MatChipsModule, MatFormFieldModule, MatIcon, MatSelectModule],
  template: `
    <div class="entete">
      <h1>Disponibilités et vœux</h1>
      <mat-form-field class="choix">
        <mat-label>Enseignant</mat-label>
        <mat-select (selectionChange)="choisir($event.value)">
          @for (e of enseignants.value(); track e.id) {
            <mat-option [value]="e.id">{{ e.nom }} {{ e.prenom }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
    </div>

    @if (enseignantId()) {
      <section class="panneau rempli">
        <h2>Disponibilités</h2>
        <p class="discret">
          Cochez les moments où l'enseignant peut assurer un cours. Sans aucune case cochée, il est
          considéré comme toujours disponible.
        </p>
        <div class="defilement">
          <table>
            <thead>
              <tr>
                <th></th>
                @for (c of creneaux.value(); track c.id) {
                  <th>{{ c.libelle }}</th>
                }
              </tr>
            </thead>
            <tbody>
              @for (j of jours; track j) {
                <tr>
                  <th>{{ libelleJour(j) }}</th>
                  @for (c of creneaux.value(); track c.id) {
                    <td>
                      <mat-checkbox
                        [aria-label]="libelleJour(j) + ' ' + c.libelle"
                        [checked]="dispos().has(cle(j, c.id))"
                        (change)="basculerDispo(j, c.id)"
                      />
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>

      <section class="panneau rempli">
        <h2>Vœux de matières</h2>
        <p class="discret">
          Sans aucun vœu, l'enseignant peut recevoir n'importe quelle matière du plan d'étude.
        </p>
        <mat-chip-listbox
          multiple
          aria-label="Vœux de matières"
          [value]="voeux()"
          (change)="voeux.set($event.value)"
        >
          @for (m of matieres.value(); track m.id) {
            <mat-chip-option [value]="m.id">
              {{ m.nom }} ({{ m.type }}){{ affectees().has(m.id) ? ' · affectée' : '' }}
            </mat-chip-option>
          }
        </mat-chip-listbox>
      </section>
      <button matButton="filled" [disabled]="enCours()" (click)="enregistrer()">
        <mat-icon>save</mat-icon> Enregistrer
      </button>
    } @else {
      <p class="panneau vide">Choisissez un enseignant pour voir et modifier ses souhaits.</p>
    }
  `,
  styles: `
    .choix {
      width: 20rem;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th,
    td {
      padding: 0.25rem 0.75rem;
      text-align: center;
      border-bottom: 1px solid var(--mat-sys-outline-variant);
    }
    th:first-child {
      text-align: left;
    }
  `,
})
export class Souhaits {
  private readonly http = inject(HttpClient);
  private readonly notifications = inject(Notifications);
  protected readonly jours = JOURS;
  protected readonly libelleJour = libelleJour;
  protected readonly cle = cle;

  protected readonly enseignants = lectureApi<Enseignant[]>(() => '/api/enseignants', []);
  protected readonly creneaux = lectureApi<Creneau[]>(() => '/api/creneaux', []);
  protected readonly matieres = lectureApi<Matiere[]>(() => '/api/matieres', []);

  protected readonly enseignantId = signal<number | null>(null);
  protected readonly dispos = signal<Map<string, CreneauJour>>(new Map());
  private readonly voeuxEnregistres = signal<Voeu[]>([]);
  protected readonly voeux = signal<number[]>([]);
  protected readonly affectees = computed(
    () =>
      new Set(
        this.voeuxEnregistres()
          .filter((v) => v.affecte)
          .map((v) => v.matiereId),
      ),
  );
  protected readonly enCours = signal(false);

  protected async choisir(id: number) {
    this.enseignantId.set(null);
    const [dispos, voeux] = await Promise.all([
      firstValueFrom(this.http.get<CreneauJour[]>(`/api/enseignants/${id}/disponibilites`)),
      firstValueFrom(this.http.get<Voeu[]>(`/api/enseignants/${id}/voeux`)),
    ]);
    this.dispos.set(new Map(dispos.map((d) => [cle(d.jour, d.creneauId), d])));
    this.recevoirVoeux(voeux);
    this.enseignantId.set(id);
  }

  protected basculerDispo(jour: Jour, creneauId: number) {
    const dispos = new Map(this.dispos());
    if (!dispos.delete(cle(jour, creneauId))) {
      dispos.set(cle(jour, creneauId), { jour, creneauId });
    }
    this.dispos.set(dispos);
  }

  protected async enregistrer() {
    const adresse = `/api/enseignants/${this.enseignantId()}`;
    this.enCours.set(true);
    try {
      await firstValueFrom(this.http.put(`${adresse}/disponibilites`, [...this.dispos().values()]));
      this.recevoirVoeux(
        await firstValueFrom(this.http.put<Voeu[]>(`${adresse}/voeux`, this.voeux())),
      );
      this.notifications.succes('Disponibilités et vœux enregistrés.');
    } catch {
      // Message déjà affiché par l'intercepteur.
    } finally {
      this.enCours.set(false);
    }
  }

  private recevoirVoeux(voeux: Voeu[]) {
    this.voeuxEnregistres.set(voeux);
    this.voeux.set(voeux.map((v) => v.matiereId));
  }
}
