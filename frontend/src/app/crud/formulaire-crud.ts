import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggle } from '@angular/material/slide-toggle';
import { firstValueFrom } from 'rxjs';
import { Champ, Ligne, Ressource } from './ressources';

interface Option {
  valeur: unknown;
  libelle: string;
}

export interface DonneesFormulaire {
  ressource: Ressource;
  /** Élément à modifier, ou null pour une création. */
  ligne: Ligne | null;
}

/** Fenêtre de création ou de modification, construite d'après les champs de la ressource. */
@Component({
  selector: 'app-formulaire-crud',
  imports: [
    MatAutocompleteModule,
    MatButton,
    MatDialogModule,
    MatFormFieldModule,
    MatInput,
    MatSelectModule,
    MatSlideToggle,
    ReactiveFormsModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ ligne ? 'Modifier' : 'Ajouter' }} – {{ ressource.titre }}</h2>
    <form [formGroup]="formulaire" (ngSubmit)="enregistrer()">
      <mat-dialog-content
        ><div class="champs">
          @for (c of ressource.champs; track c.cle) {
            @switch (c.type) {
              @case ('case') {
                <mat-slide-toggle [formControlName]="c.cle">{{ c.libelle }}</mat-slide-toggle>
              }
              @case ('choix') {
                <mat-form-field>
                  <mat-label>{{ c.libelle }}</mat-label>
                  <mat-select [formControlName]="c.cle" [required]="!!c.requis">
                    @if (!c.requis) {
                      <mat-option [value]="null">Aucun</mat-option>
                    }
                    @for (o of options()[c.cle]; track o.valeur) {
                      <mat-option [value]="o.valeur">{{ o.libelle }}</mat-option>
                    }
                  </mat-select>
                  <mat-error>Choix obligatoire</mat-error>
                </mat-form-field>
              }
              @case ('choix-multiple') {
                <mat-form-field class="large">
                  <mat-label>{{ c.libelle }}</mat-label>
                  <mat-select multiple [formControlName]="c.cle" [required]="!!c.requis">
                    @for (o of options()[c.cle]; track o.valeur) {
                      <mat-option [value]="o.valeur">{{ o.libelle }}</mat-option>
                    }
                  </mat-select>
                  <mat-error>Choisissez au moins un élément</mat-error>
                </mat-form-field>
              }
              @case ('nombre') {
                <mat-form-field>
                  <mat-label>{{ c.libelle }}</mat-label>
                  <input
                    matInput
                    type="number"
                    [min]="c.min ?? null"
                    [step]="c.pas ?? 1"
                    [formControlName]="c.cle"
                    [required]="!!c.requis"
                  />
                  <mat-error>{{ messageErreur(c) }}</mat-error>
                </mat-form-field>
              }
              @default {
                <mat-form-field>
                  <mat-label>{{ c.libelle }}</mat-label>
                  @if (c.suggestions) {
                    <input
                      matInput
                      [formControlName]="c.cle"
                      [required]="!!c.requis"
                      [matAutocomplete]="propositions"
                    />
                  } @else {
                    <input
                      matInput
                      [type]="typeHtml(c)"
                      [formControlName]="c.cle"
                      [required]="obligatoire(c)"
                      [attr.autocomplete]="c.type === 'motdepasse' ? 'new-password' : 'off'"
                    />
                  }
                  <mat-autocomplete #propositions>
                    @for (s of c.suggestions; track s) {
                      <mat-option [value]="s">{{ s }}</mat-option>
                    }
                  </mat-autocomplete>
                  @if (c.aide) {
                    <mat-hint>{{ c.aide }}</mat-hint>
                  }
                  <mat-error>{{ messageErreur(c) }}</mat-error>
                </mat-form-field>
              }
            }
          }
        </div></mat-dialog-content
      >
      <mat-dialog-actions align="end">
        <button matButton type="button" mat-dialog-close>Annuler</button>
        <button matButton="filled" [disabled]="enCours()">Enregistrer</button>
      </mat-dialog-actions>
    </form>
  `,
})
export class FormulaireCrud {
  private readonly http = inject(HttpClient);
  private readonly fenetre = inject(MatDialogRef<FormulaireCrud, boolean>);
  private readonly donnees = inject<DonneesFormulaire>(MAT_DIALOG_DATA);
  protected readonly ressource = this.donnees.ressource;
  protected readonly ligne = this.donnees.ligne;
  protected readonly options = signal<Record<string, Option[]>>({});
  protected readonly enCours = signal(false);

  protected readonly formulaire = new FormGroup<Record<string, FormControl>>(
    Object.fromEntries(
      this.ressource.champs.map((c) => {
        const vide = c.type === 'choix-multiple' ? [] : c.type === 'case' ? false : null;
        const valeur = this.ligne ? this.ligne[c.cle] : c.defaut;
        return [c.cle, new FormControl(valeur ?? vide, this.validateurs(c))];
      }),
    ),
  );

  constructor() {
    void this.chargerOptions();
  }

  protected typeHtml(c: Champ) {
    return c.type === 'motdepasse' ? 'password' : c.type === 'email' ? 'email' : 'text';
  }

  protected obligatoire(c: Champ) {
    return !!c.requis || (c.type === 'motdepasse' && !this.ligne);
  }

  protected messageErreur(c: Champ) {
    const erreurs = this.formulaire.controls[c.cle].errors ?? {};
    if (erreurs['required']) {
      return 'Champ obligatoire';
    }
    if (erreurs['email']) {
      return 'Adresse email invalide';
    }
    if (erreurs['minlength']) {
      return `${erreurs['minlength'].requiredLength} caractères au minimum`;
    }
    return erreurs['min'] ? `${c.min} au minimum` : 'Valeur invalide';
  }

  protected async enregistrer() {
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      return;
    }
    const corps = Object.fromEntries(
      Object.entries(this.formulaire.getRawValue()).map(([cle, v]) => [
        cle,
        typeof v === 'string' ? v.trim() || null : v,
      ]),
    );
    const adresse = `/api/${this.ressource.chemin}`;
    this.enCours.set(true);
    try {
      await firstValueFrom(
        this.ligne
          ? this.http.put(`${adresse}/${this.ligne.id}`, corps)
          : this.http.post(adresse, corps),
      );
      this.fenetre.close(true);
    } catch {
      // Message déjà affiché par l'intercepteur ; la saisie reste ouverte.
    } finally {
      this.enCours.set(false);
    }
  }

  private validateurs(c: Champ) {
    return [
      ...(this.obligatoire(c) ? [Validators.required] : []),
      ...(c.type === 'motdepasse' ? [Validators.minLength(8)] : []),
      ...(c.type === 'email' ? [Validators.email] : []),
      ...(c.min !== undefined ? [Validators.min(c.min)] : []),
    ];
  }

  private async chargerOptions() {
    try {
      const paires = await Promise.all(
        this.ressource.champs.map(async (c): Promise<[string, Option[]]> => {
          if (!c.source) {
            return [c.cle, c.options ?? []];
          }
          const { chemin, libelle } = c.source;
          const lignes = await firstValueFrom(this.http.get<Ligne[]>(`/api/${chemin}`));
          return [c.cle, lignes.map((l) => ({ valeur: l.id, libelle: libelle(l) }))];
        }),
      );
      this.options.set(Object.fromEntries(paires));
    } catch {
      this.fenetre.close(); // message déjà affiché par l'intercepteur
    }
  }
}
