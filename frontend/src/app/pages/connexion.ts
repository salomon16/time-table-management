import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { Router } from '@angular/router';
import { Auth } from '../core/auth';

@Component({
  selector: 'app-connexion',
  imports: [MatButton, MatFormFieldModule, MatIcon, MatIconButton, MatInput, ReactiveFormsModule],
  template: `
    <main>
      <form class="panneau" [formGroup]="formulaire" (ngSubmit)="connecter()">
        <mat-icon class="logo">calendar_month</mat-icon>
        <h1>EDT-Manager</h1>
        <p class="discret">Gestion des emplois du temps universitaires</p>
        <mat-form-field>
          <mat-label>Identifiant</mat-label>
          <input matInput formControlName="login" autocomplete="username" />
        </mat-form-field>
        <mat-form-field>
          <mat-label>Mot de passe</mat-label>
          <input
            matInput
            [type]="visible() ? 'text' : 'password'"
            formControlName="motDePasse"
            autocomplete="current-password"
          />
          <button
            matIconButton
            matSuffix
            type="button"
            [attr.aria-label]="visible() ? 'Masquer la saisie' : 'Afficher la saisie'"
            (click)="visible.set(!visible())"
          >
            <mat-icon>{{ visible() ? 'visibility_off' : 'visibility' }}</mat-icon>
          </button>
        </mat-form-field>
        @if (erreur()) {
          <p class="erreur-texte" role="alert">{{ erreur() }}</p>
        }
        <button matButton="filled" [disabled]="enCours()">Se connecter</button>
      </form>
    </main>
  `,
  styles: `
    main {
      min-height: 100dvh;
      display: grid;
      place-items: center;
      padding: 1rem;
      background: linear-gradient(
        140deg,
        var(--mat-sys-primary-container),
        var(--mat-sys-surface-container-low) 60%
      );
    }
    form {
      width: min(25rem, 100%);
      display: grid;
      gap: 1rem;
      padding: 2.25rem;
      text-align: center;
    }
    p {
      margin: 0;
    }
    .logo {
      justify-self: center;
      width: 3rem;
      height: 3rem;
      font-size: 3rem;
      color: var(--mat-sys-primary);
    }
  `,
})
export class Connexion {
  /** Adresse demandée avant la connexion (paramètre ?retour=). */
  readonly retour = input<string>();

  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  protected readonly erreur = signal('');
  protected readonly visible = signal(false);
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
    if (this.formulaire.invalid) {
      this.erreur.set("Saisissez l'identifiant et le mot de passe.");
      return;
    }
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
