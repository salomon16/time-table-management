import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Auth } from './auth';
import { RESSOURCES } from '../crud/ressources';

const lien = (chemin: string) => {
  const r = RESSOURCES.find((ressource) => ressource.chemin === chemin)!;
  return { chemin, titre: r.titre };
};

@Component({
  selector: 'app-coquille',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="bandeau">
      <button
        type="button"
        class="bouton-menu"
        aria-label="Menu"
        [attr.aria-expanded]="menuOuvert()"
        (click)="menuOuvert.set(!menuOuvert())"
      >
        ☰
      </button>
      <a routerLink="/" class="marque">EDT-Manager</a>
      <span class="espace"></span>
      <span class="profil">{{ auth.profil()?.nom }}</span>
      <button type="button" class="lien-clair" (click)="deconnecter()">Déconnexion</button>
    </header>
    <nav class="menu" [class.ouvert]="menuOuvert()" (click)="menuOuvert.set(false)">
      @for (groupe of menu; track groupe.titre) {
        @if (!groupe.admin || auth.admin()) {
          <h2>{{ groupe.titre }}</h2>
          @for (l of groupe.liens; track l.chemin) {
            <a [routerLink]="'/' + l.chemin" routerLinkActive="actif">{{ l.titre }}</a>
          }
        }
      }
    </nav>
    <main><router-outlet /></main>
  `,
})
export class Coquille {
  protected readonly auth = inject(Auth);
  private readonly router = inject(Router);
  protected readonly menuOuvert = signal(false);

  protected readonly menu = [
    {
      titre: 'Planning',
      liens: [{ chemin: 'emplois', titre: 'Emplois du temps' }, lien('creneaux'), lien('annees')],
    },
    {
      titre: 'Enseignants',
      liens: [
        lien('enseignants'),
        { chemin: 'souhaits', titre: 'Disponibilités et vœux' },
        lien('grades'),
        lien('statuts'),
      ],
    },
    {
      titre: 'Formation',
      liens: [
        'etablissements',
        'departements',
        'cursus',
        'parcours',
        'niveaux',
        'groupes',
        'semestres',
        'unites',
        'matieres',
        'plans-etude',
      ].map(lien),
    },
    { titre: 'Salles', liens: ['salles', 'types-salle', 'ressources'].map(lien) },
    { titre: 'Administration', admin: true, liens: [lien('utilisateurs')] },
  ];

  protected async deconnecter() {
    await this.auth.deconnecter();
    await this.router.navigateByUrl('/connexion');
  }
}
