import { Routes } from '@angular/router';
import { adminGuard, connecteGuard } from './core/auth';
import { RESSOURCES } from './crud/ressources';

export const routes: Routes = [
  {
    path: 'connexion',
    title: 'Connexion – EDT-Manager',
    loadComponent: () => import('./pages/connexion').then((m) => m.Connexion),
  },
  {
    path: '',
    canActivate: [connecteGuard],
    loadComponent: () => import('./core/coquille').then((m) => m.Coquille),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'emplois' },
      {
        path: 'emplois',
        title: 'Emplois du temps – EDT-Manager',
        loadComponent: () => import('./emplois/liste-emplois').then((m) => m.ListeEmplois),
      },
      {
        path: 'emplois/:id',
        title: 'Grille – EDT-Manager',
        loadComponent: () => import('./emplois/grille').then((m) => m.Grille),
      },
      {
        path: 'souhaits',
        title: 'Disponibilités et vœux – EDT-Manager',
        loadComponent: () => import('./pages/souhaits').then((m) => m.Souhaits),
      },
      {
        path: 'plans-etude/:id',
        title: "Plan d'étude – EDT-Manager",
        loadComponent: () => import('./pages/plan-etude').then((m) => m.PlanEtudePage),
      },
      ...RESSOURCES.map((ressource) => ({
        path: ressource.chemin,
        title: `${ressource.titre} – EDT-Manager`,
        data: { ressource },
        canActivate: ressource.admin ? [adminGuard] : [],
        loadComponent: () => import('./crud/page-crud').then((m) => m.PageCrud),
      })),
    ],
  },
  { path: '**', redirectTo: '' },
];
