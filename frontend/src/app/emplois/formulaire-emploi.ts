import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { firstValueFrom } from 'rxjs';
import { depuisIso, versIso } from '../core/francais';
import { lectureApi } from '../core/liste';
import { Emploi, JOURS, Jour, libelleJour } from '../core/modeles';

/** Création (donnée null) ou paramètres d'un emploi du temps ; renvoie l'emploi enregistré. */
@Component({
  selector: 'app-formulaire-emploi',
  imports: [
    MatButton,
    MatChipsModule,
    MatDatepickerModule,
    MatDialogModule,
    MatFormFieldModule,
    MatSelectModule,
    ReactiveFormsModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ emploi ? 'Modifier' : 'Créer' }} un emploi du temps</h2>
    <form [formGroup]="formulaire" (ngSubmit)="enregistrer()">
      <mat-dialog-content
        ><div class="champs">
          <mat-form-field>
            <mat-label>Année universitaire</mat-label>
            <mat-select formControlName="anneeId" required>
              @for (a of annees.value(); track a.id) {
                <mat-option [value]="a.id">{{ a.debutAnnee }}-{{ a.finAnnee }}</mat-option>
              }
            </mat-select>
            <mat-error>Choix obligatoire</mat-error>
          </mat-form-field>
          <mat-form-field>
            <mat-label>Semestre</mat-label>
            <mat-select formControlName="semestreId" required>
              @for (s of semestres.value(); track s.id) {
                <mat-option [value]="s.id">Semestre {{ s.numero }}</mat-option>
              }
            </mat-select>
            <mat-error>Choix obligatoire</mat-error>
          </mat-form-field>
          <mat-form-field class="large">
            <mat-label>Groupe</mat-label>
            <mat-select formControlName="groupeId" required>
              @for (g of groupes.value(); track g.id) {
                <mat-option [value]="g.id">{{ g.nom }} – {{ g.parcours }}</mat-option>
              }
            </mat-select>
            <mat-error>Choix obligatoire</mat-error>
          </mat-form-field>
          <mat-form-field class="large">
            <mat-label>Période</mat-label>
            <mat-date-range-input [rangePicker]="calendrier" required>
              <input
                matStartDate
                formControlName="dateDebut"
                placeholder="jj/mm/aaaa"
                aria-label="Date de début"
              />
              <input
                matEndDate
                formControlName="dateFin"
                placeholder="jj/mm/aaaa"
                aria-label="Date de fin"
              />
            </mat-date-range-input>
            <mat-datepicker-toggle matIconSuffix [for]="calendrier" />
            <mat-date-range-picker #calendrier />
            <mat-error>Saisissez deux dates valides, dans l'ordre</mat-error>
          </mat-form-field>
          <div class="large">
            <p id="libelle-jours">Jours de cours</p>
            <mat-chip-listbox multiple formControlName="jours" aria-labelledby="libelle-jours">
              @for (j of jours; track j) {
                <mat-chip-option [value]="j">{{ libelleJour(j) }}</mat-chip-option>
              }
            </mat-chip-listbox>
            @if (formulaire.controls.jours.invalid) {
              <p class="erreur-texte">Choisissez au moins un jour</p>
            }
          </div>
        </div></mat-dialog-content
      >
      <mat-dialog-actions align="end">
        <button matButton type="button" mat-dialog-close>Annuler</button>
        <button matButton="filled" [disabled]="enCours()">Enregistrer</button>
      </mat-dialog-actions>
    </form>
  `,
})
export class FormulaireEmploi {
  private readonly http = inject(HttpClient);
  private readonly fenetre = inject(MatDialogRef<FormulaireEmploi, Emploi>);
  protected readonly emploi = inject<Emploi | null>(MAT_DIALOG_DATA);
  protected readonly jours = JOURS;
  protected readonly libelleJour = libelleJour;
  protected readonly enCours = signal(false);
  protected readonly annees = lectureApi<{ id: number; debutAnnee: number; finAnnee: number }[]>(
    () => '/api/annees',
    [],
  );
  protected readonly semestres = lectureApi<{ id: number; numero: number }[]>(
    () => '/api/semestres',
    [],
  );
  protected readonly groupes = lectureApi<{ id: number; nom: string; parcours: string }[]>(
    () => '/api/groupes',
    [],
  );

  protected readonly formulaire = new FormGroup({
    anneeId: new FormControl(this.emploi?.anneeId ?? null, Validators.required),
    semestreId: new FormControl(this.emploi?.semestreId ?? null, Validators.required),
    groupeId: new FormControl(this.emploi?.groupeId ?? null, Validators.required),
    dateDebut: new FormControl(
      this.emploi ? depuisIso(this.emploi.dateDebut) : null,
      Validators.required,
    ),
    dateFin: new FormControl(
      this.emploi ? depuisIso(this.emploi.dateFin) : null,
      Validators.required,
    ),
    jours: new FormControl<Jour[]>(this.emploi?.jours ?? JOURS.slice(0, 5), {
      nonNullable: true,
      validators: Validators.required,
    }),
  });

  protected async enregistrer() {
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      return;
    }
    const saisie = this.formulaire.getRawValue();
    const corps = {
      ...saisie,
      dateDebut: versIso(saisie.dateDebut!),
      dateFin: versIso(saisie.dateFin!),
    };
    this.enCours.set(true);
    try {
      this.fenetre.close(
        await firstValueFrom(
          this.emploi
            ? this.http.put<Emploi>(`/api/emplois/${this.emploi.id}`, corps)
            : this.http.post<Emploi>('/api/emplois', corps),
        ),
      );
    } catch {
      // Message déjà affiché par l'intercepteur.
    } finally {
      this.enCours.set(false);
    }
  }
}
