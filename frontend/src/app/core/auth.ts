import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

export interface Profil {
  login: string;
  nom: string;
  role: 'ADMIN' | 'USER';
}

@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly http = inject(HttpClient);
  readonly profil = signal<Profil | null>(null);
  readonly admin = computed(() => this.profil()?.role === 'ADMIN');

  /** Retrouve la session en cours, par exemple après un rechargement de la page. */
  async charger(): Promise<Profil | null> {
    if (!this.profil()) {
      try {
        this.profil.set(await firstValueFrom(this.http.get<Profil>('/api/auth/me')));
      } catch {
        this.profil.set(null);
      }
    }
    return this.profil();
  }

  async connecter(login: string, motDePasse: string): Promise<void> {
    const corps = new URLSearchParams({ username: login, password: motDePasse });
    await firstValueFrom(
      this.http.post('/api/auth/login', corps.toString(), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      }),
    );
    await this.charger();
  }

  async deconnecter(): Promise<void> {
    await firstValueFrom(this.http.post('/api/auth/logout', null));
    this.profil.set(null);
  }
}

export const connecteGuard: CanActivateFn = async (_route, etat) => {
  const auth = inject(Auth);
  const router = inject(Router);
  return (
    (await auth.charger()) !== null ||
    router.createUrlTree(['/connexion'], { queryParams: { retour: etat.url } })
  );
};

export const adminGuard: CanActivateFn = async () => {
  const auth = inject(Auth);
  const router = inject(Router);
  await auth.charger();
  return auth.admin() || router.createUrlTree(['/']);
};
