import { DatePipe } from '@angular/common';
import { HttpClient, httpResource } from '@angular/common/http';
import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, firstValueFrom } from 'rxjs';
import { lectureApi } from '../core/liste';
import { Creneau, Emploi, Jour, Palette, Seance, libelleJour } from '../core/modeles';
import { Notifications } from '../core/notifications';
import { FormulaireEmploi } from './formulaire-emploi';

/** Élément tenu par l'utilisateur, par glisser-déposer ou après un clic. */
interface Prise {
  type: 'matiere' | 'enseignant' | 'salle' | 'seance';
  id: number;
}

/**
 * Grille d'un emploi du temps. On place une matière dans une case, puis un enseignant et une salle
 * sur la séance obtenue. Chaque action fonctionne au glisser-déposer, ou en cliquant l'élément puis
 * la case (clavier et écran tactile). Le serveur vérifie les conflits.
 */
@Component({
  selector: 'app-grille',
  imports: [DatePipe, FormulaireEmploi, RouterLink],
  template: `
    <a routerLink="/emplois" class="sans-impression">← Emplois du temps</a>
    @if (emploi.hasValue()) {
      @let e = emploi.value();
      <div class="entete">
        <div>
          <h1>{{ e.groupe }}</h1>
          <p class="discret">
            {{ e.parcours }} · Semestre {{ e.semestre }} · {{ e.annee }} · du
            {{ e.dateDebut | date: 'longDate' }} au {{ e.dateFin | date: 'longDate' }}
          </p>
        </div>
        <div class="actions sans-impression">
          <button type="button" (click)="formulaire.ouvrir(e)">Paramètres</button>
          <button type="button" (click)="imprimer()">Imprimer / PDF</button>
        </div>
      </div>

      <p class="consigne sans-impression" aria-live="polite">
        @if (prise(); as p) {
          {{ consigne(p) }}
          <button type="button" class="lien" (click)="prise.set(null)">Annuler</button>
        } @else {
          Glissez une matière dans une case, puis un enseignant et une salle. Vous pouvez aussi
          cliquer sur un élément, puis sur la case.
        }
      </p>

      <div class="planning">
        <div class="carte tableau">
          <table class="grille">
            <thead>
              <tr>
                <th></th>
                @for (c of creneaux.value(); track c.id) {
                  <th>{{ c.libelle }}</th>
                }
              </tr>
            </thead>
            <tbody>
              @for (j of e.jours; track j) {
                <tr>
                  <th>{{ libelleJour(j) }}</th>
                  @for (c of creneaux.value(); track c.id) {
                    @let s = seance(j, c.id);
                    @let possible = acceptable(j, c.id);
                    <td
                      [class.possible]="prise() && possible"
                      [class.impossible]="prise() && !possible"
                      (dragover)="survoler($event)"
                      (drop)="deposer($event, j, c.id)"
                    >
                      @if (s) {
                        <div
                          class="seance"
                          draggable="true"
                          [class.tp]="s.type === 'TP'"
                          [class.tenue]="tient('seance', s.id)"
                          (dragstart)="glisser($event, 'seance', s.id)"
                          (dragend)="prise.set(null)"
                        >
                          <strong>{{ s.matiere }}</strong>
                          <span [class.manque]="!s.enseignant">
                            {{ s.enseignant ?? 'Enseignant à définir' }}
                            @if (s.enseignant) {
                              <button
                                type="button"
                                class="retirer"
                                [attr.aria-label]="'Retirer ' + s.enseignant"
                                (click)="modifier(s, { enseignantId: null })"
                              >
                                ×
                              </button>
                            }
                          </span>
                          <span [class.manque]="!s.salle">
                            {{ s.salle ?? 'Salle à définir' }}
                            @if (s.salle) {
                              <button
                                type="button"
                                class="retirer"
                                [attr.aria-label]="'Retirer la salle ' + s.salle"
                                (click)="modifier(s, { salleId: null })"
                              >
                                ×
                              </button>
                            }
                          </span>
                          @if (!prise()) {
                            <span class="outils sans-impression">
                              <button type="button" class="lien" (click)="tenir('seance', s.id)">
                                Déplacer
                              </button>
                              <button type="button" class="lien danger" (click)="supprimer(s)">
                                Supprimer
                              </button>
                            </span>
                          }
                        </div>
                      }
                      @if (prise() && !glisse()) {
                        <button type="button" class="placer" (click)="poser(j, c.id)">
                          Placer ici
                          <span class="masque">{{ libelleJour(j) }} {{ c.libelle }}</span>
                        </button>
                      }
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
          @if (!creneaux.isLoading() && !creneaux.value().length) {
            <p class="discret">Aucun horaire défini : <a routerLink="/creneaux">ajoutez-en</a>.</p>
          }
        </div>

        <aside class="palette sans-impression">
          @for (section of sections(); track section.type) {
            <section class="carte">
              <h2>{{ section.titre }}</h2>
              @for (item of section.items; track item.id) {
                <button
                  type="button"
                  class="etiquette"
                  draggable="true"
                  [class]="section.type"
                  [class.tenue]="tient(section.type, item.id)"
                  [attr.aria-pressed]="tient(section.type, item.id)"
                  (click)="tenir(section.type, item.id)"
                  (dragstart)="glisser($event, section.type, item.id)"
                  (dragend)="prise.set(null)"
                >
                  {{ item.nom }}
                  @if (item.precision) {
                    <small>{{ item.precision }}</small>
                  }
                </button>
              } @empty {
                <p class="discret">{{ section.vide }}</p>
              }
            </section>
          }
        </aside>
      </div>
    }
    <app-formulaire-emploi #formulaire (enregistre)="recharger()" />
  `,
})
export class Grille {
  readonly id = input.required<string>();

  private readonly http = inject(HttpClient);
  private readonly notifications = inject(Notifications);
  protected readonly libelleJour = libelleJour;

  protected readonly emploi = httpResource<Emploi>(() => `/api/emplois/${this.id()}`);
  protected readonly creneaux = lectureApi<Creneau[]>(() => '/api/creneaux', []);
  protected readonly seances = lectureApi<Seance[]>(() => `/api/emplois/${this.id()}/seances`, []);
  private readonly palette = lectureApi<Palette>(() => `/api/emplois/${this.id()}/palette`, {
    matieres: [],
    enseignants: [],
    salles: [],
  });

  protected readonly prise = signal<Prise | null>(null);
  protected readonly glisse = signal(false);
  private enCours = false;

  protected readonly sections = computed(() => {
    const { matieres, enseignants, salles } = this.palette.value();
    return [
      {
        type: 'matiere' as const,
        titre: 'Matières',
        vide: "Aucun plan d'étude pour ce parcours et ce semestre.",
        items: matieres.map((m) => ({ id: m.id, nom: m.nom, precision: m.type })),
      },
      {
        type: 'enseignant' as const,
        titre: 'Enseignants',
        vide: 'Aucun enseignant dans ce département.',
        items: enseignants.map((e) => ({ id: e.id, nom: e.nom, precision: '' })),
      },
      {
        type: 'salle' as const,
        titre: 'Salles',
        vide: 'Aucune salle disponible dans ce département.',
        items: salles.map((s) => ({
          id: s.id,
          nom: s.numero,
          precision: [s.type, s.capacite && `${s.capacite} places`].filter(Boolean).join(', '),
        })),
      },
    ];
  });

  protected seance(jour: Jour, creneauId: number) {
    return this.seances.value().find((s) => s.jour === jour && s.creneauId === creneauId);
  }

  /** Indication visuelle ; le serveur reste seul juge, notamment pour les autres groupes. */
  protected acceptable(jour: Jour, creneauId: number): boolean {
    const prise = this.prise();
    const seance = this.seance(jour, creneauId);
    if (!prise) {
      return true;
    }
    switch (prise.type) {
      case 'matiere':
        return !seance;
      case 'salle':
        return !!seance;
      case 'enseignant': {
        const e = this.palette.value().enseignants.find((x) => x.id === prise.id);
        return (
          !!seance &&
          !!e &&
          (!e.matiereIds.length || e.matiereIds.includes(seance.matiereId)) &&
          this.disponible(e.id, jour, creneauId)
        );
      }
      case 'seance': {
        const tenue = this.seances.value().find((s) => s.id === prise.id);
        return (
          seance?.id !== prise.id &&
          (!tenue?.enseignantId || this.disponible(tenue.enseignantId, jour, creneauId))
        );
      }
    }
  }

  private disponible(enseignantId: number, jour: Jour, creneauId: number) {
    const dispos =
      this.palette.value().enseignants.find((e) => e.id === enseignantId)?.disponibilites ?? [];
    return !dispos.length || dispos.some((d) => d.jour === jour && d.creneauId === creneauId);
  }

  protected consigne(prise: Prise) {
    switch (prise.type) {
      case 'matiere':
        return 'Choisissez la case où placer cette matière.';
      case 'enseignant':
        return 'Choisissez la séance à confier à cet enseignant.';
      case 'salle':
        return 'Choisissez la séance qui aura lieu dans cette salle.';
      case 'seance':
        return "Choisissez la nouvelle case. Si elle est occupée, les deux séances s'échangent.";
    }
  }

  protected tient(type: Prise['type'], id: number) {
    const prise = this.prise();
    return prise?.type === type && prise.id === id;
  }

  protected tenir(type: Prise['type'], id: number) {
    this.glisse.set(false);
    this.prise.set(this.tient(type, id) ? null : { type, id });
  }

  protected glisser(evenement: DragEvent, type: Prise['type'], id: number) {
    evenement.dataTransfer?.setData('text/plain', `${type}:${id}`); // requis par Firefox
    this.glisse.set(true);
    this.prise.set({ type, id });
  }

  protected survoler(evenement: DragEvent) {
    if (this.prise()) {
      evenement.preventDefault(); // autorise le dépôt
    }
  }

  protected deposer(evenement: DragEvent, jour: Jour, creneauId: number) {
    evenement.preventDefault();
    void this.poser(jour, creneauId);
  }

  protected async poser(jour: Jour, creneauId: number) {
    const prise = this.prise();
    const seance = this.seance(jour, creneauId);
    this.prise.set(null);
    if (!prise) {
      return;
    }
    if (prise.type === 'seance') {
      if (seance?.id !== prise.id) {
        await this.appliquer(
          this.http.post<Seance[]>(`/api/seances/${prise.id}/deplacer`, { jour, creneauId }),
        );
      }
    } else if (seance) {
      await this.modifier(seance, { [`${prise.type}Id`]: prise.id });
    } else if (prise.type === 'matiere') {
      await this.appliquer(
        this.http.post<Seance[]>(`/api/emplois/${this.id()}/seances`, {
          jour,
          creneauId,
          matiereId: prise.id,
        }),
      );
    } else {
      this.notifications.erreur("Placez d'abord une matière dans cette case.");
    }
  }

  protected modifier(
    seance: Seance,
    changement: Partial<Pick<Seance, 'matiereId' | 'enseignantId' | 'salleId'>>,
  ) {
    const { matiereId, enseignantId, salleId } = { ...seance, ...changement };
    return this.appliquer(
      this.http.put<Seance[]>(`/api/seances/${seance.id}`, { matiereId, enseignantId, salleId }),
    );
  }

  protected supprimer(seance: Seance) {
    return this.appliquer(this.http.delete<Seance[]>(`/api/seances/${seance.id}`));
  }

  protected recharger() {
    this.notifications.succes('Paramètres enregistrés.');
    this.emploi.reload();
    this.palette.reload();
    this.seances.reload();
  }

  protected imprimer() {
    window.print();
  }

  /** Exécute une opération à la fois ; chacune renvoie la grille complète à jour. */
  private async appliquer(operation: Observable<Seance[]>) {
    if (this.enCours) {
      return;
    }
    this.enCours = true;
    try {
      this.seances.set(await firstValueFrom(operation));
    } catch {
      this.seances.reload(); // conflit affiché par l'intercepteur
    } finally {
      this.enCours = false;
    }
  }
}
