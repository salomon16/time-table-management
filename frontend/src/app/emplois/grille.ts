import { DatePipe } from '@angular/common';
import { HttpClient, httpResource } from '@angular/common/http';
import { Component, computed, inject, input, signal } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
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
  imports: [DatePipe, MatButton, MatIcon, MatIconButton, MatTooltip, RouterLink],
  template: `
    <a routerLink="/emplois" class="retour sans-impression">
      <mat-icon>arrow_back</mat-icon> Emplois du temps
    </a>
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
          <button matButton="outlined" (click)="parametrer(e)">
            <mat-icon>tune</mat-icon> Paramètres
          </button>
          <button matButton="outlined" (click)="imprimer()">
            <mat-icon>print</mat-icon> Imprimer / PDF
          </button>
        </div>
      </div>

      <div class="consigne sans-impression" [class.active]="prise()" aria-live="polite">
        <mat-icon>{{ prise() ? 'touch_app' : 'info' }}</mat-icon>
        @if (prise(); as p) {
          <span>{{ consigne(p) }}</span>
          <button matButton (click)="prise.set(null)">Annuler</button>
        } @else {
          <span>
            Glissez une matière dans une case, puis un enseignant et une salle. Vous pouvez aussi
            cliquer sur un élément, puis sur la case.
          </span>
        }
      </div>

      <div class="planning">
        <div class="panneau defilement">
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
                          <span class="ligne" [class.manque]="!s.enseignant">
                            <mat-icon>person</mat-icon>
                            {{ s.enseignant ?? 'Enseignant à définir' }}
                            @if (s.enseignant) {
                              <button
                                type="button"
                                class="retirer sans-impression"
                                [attr.aria-label]="'Retirer ' + s.enseignant"
                                (click)="modifier(s, { enseignantId: null })"
                              >
                                <mat-icon>close</mat-icon>
                              </button>
                            }
                          </span>
                          <span class="ligne" [class.manque]="!s.salle">
                            <mat-icon>meeting_room</mat-icon>
                            {{ s.salle ?? 'Salle à définir' }}
                            @if (s.salle) {
                              <button
                                type="button"
                                class="retirer sans-impression"
                                [attr.aria-label]="'Retirer la salle ' + s.salle"
                                (click)="modifier(s, { salleId: null })"
                              >
                                <mat-icon>close</mat-icon>
                              </button>
                            }
                          </span>
                          @if (!prise()) {
                            <span class="outils sans-impression">
                              <button
                                matIconButton
                                matTooltip="Déplacer"
                                aria-label="Déplacer"
                                (click)="tenir('seance', s.id)"
                              >
                                <mat-icon>open_with</mat-icon>
                              </button>
                              <button
                                matIconButton
                                matTooltip="Supprimer la séance"
                                aria-label="Supprimer la séance"
                                (click)="supprimer(s)"
                              >
                                <mat-icon>delete</mat-icon>
                              </button>
                            </span>
                          }
                        </div>
                      }
                      @if (prise() && !glisse()) {
                        <button matButton class="placer" (click)="poser(j, c.id)">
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
            <p class="vide">Aucun horaire défini : <a routerLink="/creneaux">ajoutez-en</a>.</p>
          }
        </div>

        <aside class="sans-impression">
          @for (section of sections(); track section.type) {
            <section class="panneau palette">
              <h2>
                <mat-icon>{{ section.icone }}</mat-icon> {{ section.titre }}
              </h2>
              <div class="etiquettes">
                @for (item of section.items; track item.id) {
                  <button
                    type="button"
                    class="etiquette"
                    draggable="true"
                    [class.tenue]="tient(section.type, item.id)"
                    [attr.aria-pressed]="tient(section.type, item.id)"
                    (click)="tenir(section.type, item.id)"
                    (dragstart)="glisser($event, section.type, item.id)"
                    (dragend)="prise.set(null)"
                  >
                    <mat-icon>drag_indicator</mat-icon>
                    <span>
                      {{ item.nom }}
                      @if (item.precision) {
                        <small>{{ item.precision }}</small>
                      }
                    </span>
                  </button>
                } @empty {
                  <p class="discret">{{ section.vide }}</p>
                }
              </div>
            </section>
          }
        </aside>
      </div>
    }
  `,
  styles: `
    .consigne {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      min-height: 3rem;
      padding: 0.25rem 1rem;
      margin-bottom: 1rem;
      border-radius: 12px;
      background: var(--mat-sys-surface-container-high);
    }
    .consigne mat-icon {
      flex: none;
    }
    .consigne.active {
      color: var(--mat-sys-on-primary-container);
      background: var(--mat-sys-primary-container);
    }
    .planning {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 17rem;
      gap: 1rem;
      align-items: start;
    }
    .grille {
      width: 100%;
      min-width: 46rem;
      table-layout: fixed;
      border-collapse: collapse;
    }
    .grille th {
      padding: 0.75rem;
      text-align: left;
      font-weight: 600;
    }
    .grille thead th {
      color: var(--mat-sys-on-surface-variant);
    }
    .grille th:first-child {
      width: 6.5rem;
    }
    .grille td {
      height: 7.5rem;
      padding: 0.35rem;
      vertical-align: top;
      border: solid var(--mat-sys-outline-variant);
      border-width: 1px 0 0 1px;
    }
    .grille tbody th {
      border-top: 1px solid var(--mat-sys-outline-variant);
    }
    .possible {
      outline: 2px dashed var(--mat-sys-primary);
      outline-offset: -4px;
    }
    .impossible {
      background: var(--mat-sys-surface-container-high);
    }
    .seance {
      position: relative;
      display: grid;
      gap: 0.25rem;
      padding: 0.6rem 0.7rem;
      border-radius: 10px;
      border-left: 4px solid var(--mat-sys-primary);
      color: var(--mat-sys-on-primary-container);
      background: var(--mat-sys-primary-container);
      cursor: grab;
    }
    .seance.tp {
      border-left-color: var(--mat-sys-tertiary);
      color: var(--mat-sys-on-tertiary-container);
      background: var(--mat-sys-tertiary-container);
    }
    .tenue {
      box-shadow: 0 0 0 2px var(--mat-sys-primary);
    }
    .ligne {
      display: flex;
      align-items: center;
      gap: 0.3rem;
    }
    .ligne mat-icon {
      flex: none;
      width: 1rem;
      height: 1rem;
      font-size: 1rem;
    }
    .manque {
      font-style: italic;
      color: var(--mat-sys-error);
    }
    .retirer {
      display: inline-flex;
      padding: 0.2rem;
      border: 0;
      border-radius: 50%;
      color: inherit;
      background: none;
      cursor: pointer;
    }
    .outils {
      display: flex;
      justify-content: flex-end;
      margin: -0.35rem -0.4rem -0.4rem 0;
    }
    .placer {
      width: 100%;
      margin-top: 0.35rem;
    }
    .palette {
      padding: 1rem;
    }
    .palette h2 {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .etiquettes {
      display: grid;
      gap: 0.4rem;
      max-height: 19rem;
      overflow-y: auto;
      padding: 2px;
    }
    .etiquette {
      display: flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.4rem 0.5rem;
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: 10px;
      font: inherit;
      text-align: left;
      color: inherit;
      background: var(--mat-sys-surface-container-lowest);
      cursor: grab;
    }
    .etiquette:hover {
      background: var(--mat-sys-surface-container-high);
    }
    .etiquette mat-icon {
      flex: none;
      color: var(--mat-sys-outline);
    }
    .etiquette small {
      display: block;
      color: var(--mat-sys-on-surface-variant);
    }
    @media (max-width: 1100px) {
      .planning {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    @media print {
      .planning {
        display: block;
      }
      .seance {
        print-color-adjust: exact;
      }
      .grille td {
        height: 5.5rem;
      }
    }
  `,
})
export class Grille {
  readonly id = input.required<string>();

  private readonly http = inject(HttpClient);
  private readonly dialogue = inject(MatDialog);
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
        icone: 'menu_book',
        vide: "Aucun plan d'étude pour ce parcours et ce semestre.",
        items: matieres.map((m) => ({ id: m.id, nom: m.nom, precision: m.type })),
      },
      {
        type: 'enseignant' as const,
        titre: 'Enseignants',
        icone: 'person',
        vide: 'Aucun enseignant dans ce département.',
        items: enseignants.map((e) => ({ id: e.id, nom: e.nom, precision: '' })),
      },
      {
        type: 'salle' as const,
        titre: 'Salles',
        icone: 'meeting_room',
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

  protected async parametrer(emploi: Emploi) {
    const fenetre = this.dialogue.open<FormulaireEmploi, Emploi, Emploi>(FormulaireEmploi, {
      data: emploi,
      width: '40rem',
      maxWidth: '95vw',
    });
    if (await firstValueFrom(fenetre.afterClosed())) {
      this.notifications.succes('Paramètres enregistrés.');
      this.emploi.reload();
      this.palette.reload();
      this.seances.reload();
    }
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
