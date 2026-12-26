import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbar } from '@angular/material/toolbar';
import { MatTooltip } from '@angular/material/tooltip';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import { RESSOURCES } from '../crud/ressources';
import { Auth } from './auth';
import { Theme } from './theme';

const lien = (chemin: string, icone: string) => {
  const r = RESSOURCES.find((ressource) => ressource.chemin === chemin)!;
  return { chemin, icone, titre: r.titre };
};

@Component({
  selector: 'app-coquille',
  imports: [
    MatIcon,
    MatIconButton,
    MatListModule,
    MatMenuModule,
    MatSidenavModule,
    MatToolbar,
    MatTooltip,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
  ],
  template: `
    <mat-toolbar class="barre sans-impression">
      <button matIconButton aria-label="Menu" (click)="volet.toggle()">
        <mat-icon>menu</mat-icon>
      </button>
      <a routerLink="/" class="marque"><mat-icon>calendar_month</mat-icon> EDT-Manager</a>
      <span class="espace"></span>
      <button
        matIconButton
        [matTooltip]="theme.sombre() ? 'Thème clair' : 'Thème sombre'"
        [attr.aria-label]="theme.sombre() ? 'Thème clair' : 'Thème sombre'"
        (click)="theme.basculer()"
      >
        <mat-icon>{{ theme.sombre() ? 'light_mode' : 'dark_mode' }}</mat-icon>
      </button>
      <button matIconButton aria-label="Mon compte" [matMenuTriggerFor]="compte">
        <mat-icon>account_circle</mat-icon>
      </button>
      <mat-menu #compte>
        <div class="identite" (click)="$event.stopPropagation()">
          <strong>{{ auth.profil()?.nom }}</strong>
          <span class="discret">{{ auth.admin() ? 'Administrateur' : 'Utilisateur' }}</span>
        </div>
        <button mat-menu-item (click)="deconnecter()">
          <mat-icon>logout</mat-icon> Déconnexion
        </button>
      </mat-menu>
    </mat-toolbar>
    <mat-sidenav-container>
      <mat-sidenav
        #volet
        class="sans-impression"
        [mode]="etroit() ? 'over' : 'side'"
        [opened]="!etroit()"
      >
        <mat-nav-list aria-label="Menu principal">
          @for (groupe of menu; track groupe.titre) {
            @if (!groupe.admin || auth.admin()) {
              <h2 matSubheader>{{ groupe.titre }}</h2>
              @for (l of groupe.liens; track l.chemin) {
                <a
                  mat-list-item
                  [routerLink]="'/' + l.chemin"
                  routerLinkActive
                  #actif="routerLinkActive"
                  [activated]="actif.isActive"
                  (click)="etroit() && volet.close()"
                >
                  <mat-icon matListItemIcon>{{ l.icone }}</mat-icon>
                  <span matListItemTitle>{{ l.titre }}</span>
                </a>
              }
            }
          }
        </mat-nav-list>
      </mat-sidenav>
      <mat-sidenav-content>
        <main><router-outlet /></main>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      height: 100dvh;
    }
    .barre {
      gap: 0.5rem;
      background: var(--mat-sys-surface);
      border-bottom: 1px solid var(--mat-sys-outline-variant);
    }
    .marque {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-weight: 700;
      text-decoration: none;
    }
    .espace {
      flex: 1;
    }
    .identite {
      display: grid;
      padding: 0.5rem 1rem;
    }
    mat-sidenav-container {
      flex: 1;
      background: transparent;
    }
    mat-sidenav {
      width: 17rem;
      padding: 0 0.5rem;
      background: var(--mat-sys-surface);
      border-radius: 0;
    }
    main {
      max-width: 100rem;
      padding: 1.5rem;
    }
    @media (max-width: 900px) {
      main {
        padding: 1rem;
      }
    }
    @media print {
      :host {
        display: block;
        height: auto;
      }
      main {
        padding: 0;
      }
    }
  `,
})
export class Coquille {
  protected readonly auth = inject(Auth);
  protected readonly theme = inject(Theme);
  private readonly router = inject(Router);
  protected readonly etroit = toSignal(
    inject(BreakpointObserver)
      .observe('screen and (max-width: 900px)')
      .pipe(map((r) => r.matches)),
    { initialValue: false },
  );

  protected readonly menu = [
    {
      titre: 'Planning',
      liens: [
        { chemin: 'emplois', titre: 'Emplois du temps', icone: 'calendar_view_week' },
        lien('creneaux', 'schedule'),
        lien('annees', 'event'),
      ],
    },
    {
      titre: 'Enseignants',
      liens: [
        lien('enseignants', 'groups'),
        { chemin: 'souhaits', titre: 'Disponibilités et vœux', icone: 'event_available' },
        lien('grades', 'military_tech'),
        lien('statuts', 'badge'),
      ],
    },
    {
      titre: 'Formation',
      liens: [
        lien('etablissements', 'account_balance'),
        lien('departements', 'domain'),
        lien('cursus', 'school'),
        lien('parcours', 'route'),
        lien('niveaux', 'stairs'),
        lien('groupes', 'diversity_3'),
        lien('semestres', 'date_range'),
        lien('unites', 'widgets'),
        lien('matieres', 'menu_book'),
        lien('plans-etude', 'list_alt'),
      ],
    },
    {
      titre: 'Salles',
      liens: [
        lien('salles', 'meeting_room'),
        lien('types-salle', 'category'),
        lien('ressources', 'devices'),
      ],
    },
    { titre: 'Administration', admin: true, liens: [lien('utilisateurs', 'manage_accounts')] },
  ];

  protected async deconnecter() {
    await this.auth.deconnecter();
    await this.router.navigateByUrl('/connexion');
  }
}
