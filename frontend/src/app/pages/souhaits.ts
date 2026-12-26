import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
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
  template: `
    <div class="entete"><h1>Disponibilités et vœux</h1></div>
    <label class="selecteur">
      Enseignant
      <select [value]="enseignantId() ?? ''" (change)="choisir($any($event.target).value)">
        <option value="">Choisir…</option>
        @for (e of enseignants.value(); track e.id) {
          <option [value]="e.id">{{ e.nom }} {{ e.prenom }}</option>
        }
      </select>
    </label>

    @if (enseignantId()) {
      <section class="carte">
        <h2>Disponibilités</h2>
        <p class="discret">
          Cochez les moments où l'enseignant peut assurer un cours. Sans aucune case cochée, il est
          considéré comme toujours disponible.
        </p>
        <div class="tableau">
          <table class="disponibilites">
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
                      <input
                        type="checkbox"
                        [attr.aria-label]="libelleJour(j) + ' ' + c.libelle"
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

      <section class="carte">
        <h2>Vœux de matières</h2>
        <p class="discret">
          Sans aucun vœu, l'enseignant peut recevoir n'importe quelle matière du plan d'étude.
        </p>
        <div class="liste-cases">
          @for (m of matieres.value(); track m.id) {
            <label class="case">
              <input type="checkbox" [checked]="voeux().has(m.id)" (change)="basculerVoeu(m.id)" />
              {{ m.nom }} <span class="discret">({{ m.type }})</span>
              @if (affectees().has(m.id)) {
                <span class="badge">affectée</span>
              }
            </label>
          }
        </div>
      </section>
      <div class="actions fin">
        <button type="button" class="principal" [disabled]="enCours()" (click)="enregistrer()">
          Enregistrer
        </button>
      </div>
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
  protected readonly voeux = signal<Set<number>>(new Set());
  protected readonly affectees = computed(
    () =>
      new Set(
        this.voeuxEnregistres()
          .filter((v) => v.affecte)
          .map((v) => v.matiereId),
      ),
  );
  protected readonly enCours = signal(false);

  protected async choisir(valeur: string) {
    const id = Number(valeur) || null;
    this.enseignantId.set(null);
    if (!id) {
      return;
    }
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

  protected basculerVoeu(matiereId: number) {
    const voeux = new Set(this.voeux());
    if (!voeux.delete(matiereId)) {
      voeux.add(matiereId);
    }
    this.voeux.set(voeux);
  }

  protected async enregistrer() {
    const adresse = `/api/enseignants/${this.enseignantId()}`;
    this.enCours.set(true);
    try {
      await firstValueFrom(this.http.put(`${adresse}/disponibilites`, [...this.dispos().values()]));
      this.recevoirVoeux(
        await firstValueFrom(this.http.put<Voeu[]>(`${adresse}/voeux`, [...this.voeux()])),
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
    this.voeux.set(new Set(voeux.map((v) => v.matiereId)));
  }
}
