import { httpResource } from '@angular/common/http';
import { Component, computed, input } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { lectureApi } from '../core/liste';
import { Matiere, PlanEtude } from '../core/modeles';

type Colonne = 'volumeCours' | 'volumeTd' | 'volumeTp' | 'credit' | 'coefficient';

/** Plan d'étude présenté par unité d'enseignement, avec volumes horaires et totaux. */
@Component({
  selector: 'app-plan-etude',
  imports: [MatButton, MatIcon, RouterLink],
  template: `
    <a routerLink="/plans-etude" class="retour sans-impression"
      ><mat-icon>arrow_back</mat-icon> Plans d'étude</a
    >
    @if (plan.hasValue()) {
      <div class="entete">
        <h1>{{ plan.value().parcours }} – Semestre {{ plan.value().semestre }}</h1>
        <button matButton="outlined" class="sans-impression" (click)="imprimer()">
          <mat-icon>print</mat-icon> Imprimer / PDF
        </button>
      </div>
      <div class="panneau defilement">
        <table>
          <thead>
            <tr>
              <th>Unité d'enseignement</th>
              <th>Matière</th>
              <th class="nombre">Cours (h)</th>
              <th class="nombre">TD (h)</th>
              <th class="nombre">TP (h)</th>
              <th class="nombre">Crédit</th>
              <th class="nombre">Coefficient</th>
            </tr>
          </thead>
          <tbody>
            @for (u of unites(); track u.id) {
              @for (m of u.matieres; track m.id) {
                <tr>
                  @if ($first) {
                    <th [attr.rowspan]="u.matieres.length">{{ u.nom }}</th>
                  }
                  <td>{{ m.nom }}</td>
                  @for (c of colonnes; track c) {
                    <td class="nombre">{{ m[c] ?? '–' }}</td>
                  }
                </tr>
              }
            }
          </tbody>
          <tfoot>
            <tr>
              <th colspan="2">Total</th>
              @for (c of colonnes; track c) {
                <th class="nombre">{{ total(c) }}</th>
              }
            </tr>
          </tfoot>
        </table>
      </div>
    }
  `,
  styles: `
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th,
    td {
      padding: 0.8rem 1rem;
      text-align: left;
      border-bottom: 1px solid var(--mat-sys-outline-variant);
    }
    thead th {
      color: var(--mat-sys-on-surface-variant);
    }
    tfoot th {
      border-bottom: 0;
      background: var(--mat-sys-surface-container);
    }
    .nombre {
      text-align: right;
    }
  `,
})
export class PlanEtudePage {
  readonly id = input.required<string>();
  protected readonly colonnes: Colonne[] = [
    'volumeCours',
    'volumeTd',
    'volumeTp',
    'credit',
    'coefficient',
  ];
  protected readonly plan = httpResource<PlanEtude>(() => `/api/plans-etude/${this.id()}`);
  private readonly toutes = lectureApi<Matiere[]>(() => '/api/matieres', []);

  private readonly matieres = computed(() => {
    const ids = new Set(this.plan.hasValue() ? this.plan.value().matiereIds : []);
    return this.toutes.value().filter((m) => ids.has(m.id));
  });

  protected readonly unites = computed(() => {
    const unites = new Map<number, { id: number; nom: string; matieres: Matiere[] }>();
    for (const m of this.matieres()) {
      const unite = unites.get(m.uniteId) ?? { id: m.uniteId, nom: m.unite, matieres: [] };
      unite.matieres.push(m);
      unites.set(m.uniteId, unite);
    }
    return [...unites.values()].sort((a, b) => a.nom.localeCompare(b.nom));
  });

  protected total(colonne: Colonne) {
    return this.matieres().reduce((somme, m) => somme + (m[colonne] ?? 0), 0);
  }

  protected imprimer() {
    window.print();
  }
}
