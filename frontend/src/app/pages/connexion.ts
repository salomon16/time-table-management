import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Auth } from '../core/auth';

@Component({
  selector: 'app-connexion',
  imports: [ReactiveFormsModule],
  template: `
    <main class="connexion">
      <form class="carte" [formGroup]="formulaire" (ngSubmit)="connecter()">
        <h1>EDT-Manager</h1>
        <p class="discret">Gestion des emplois du temps universitaires</p>
        <label>
          Identifiant
          <input formControlName="login" autocomplete="username" />
        </label>
        <label>
          Mot de passe
          <input type="password" formControlName="motDePasse" autocomplete="current-password" />
        </label>
        @if (erreur()) {
          <p class="message-erreur" role="alert">{{ erreur() }}</p>
        }
        <button class="principal" [disabled]="formulaire.invalid || enCours()">Se connecter</button>
      </form>
    </main>
  `,
})
export class Connexion {
  /** Adresse demandée avant la connexion (paramètre ?retour=). */
  readonly retour = input<string>();

  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  protected readonly erreur = signal('');
  protected readonly enCours = signal(false);
  protected readonly formulaire = new FormGroup({
    login: new FormControl('', { nonNullable: true, validators: Validators.required }),
    motDePasse: new FormControl('', { nonNullable: true, validators: Validators.required }),
  });

  constructor() {
    // Obtient le jeton CSRF nécessaire au formulaire, et saute l'écran si la session est active.
    void this.auth.charger().then((profil) => profil && this.continuer());
  }

  protected async connecter() {
    this.enCours.set(true);
    this.erreur.set('');
    const { login, motDePasse } = this.formulaire.getRawValue();
    try {
      await this.auth.connecter(login, motDePasse);
      await this.continuer();
    } catch (e) {
      const refuse = e instanceof HttpErrorResponse && e.status === 401;
      this.erreur.set(
        refuse ? 'Identifiant ou mot de passe incorrect.' : 'Connexion impossible, réessayez.',
      );
    } finally {
      this.enCours.set(false);
    }
  }

  private continuer() {
    const retour = this.retour();
    const interne = retour?.startsWith('/') && !retour.startsWith('//');
    return this.router.navigateByUrl(interne ? retour! : '/');
  }
}
