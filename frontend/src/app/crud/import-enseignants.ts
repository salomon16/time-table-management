import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { firstValueFrom } from 'rxjs';
import { lectureApi } from '../core/liste';
import { Notifications } from '../core/notifications';

@Component({
  selector: 'app-import-enseignants',
  imports: [
    MatButton,
    MatDialogModule,
    MatFormFieldModule,
    MatInput,
    MatSelectModule,
    ReactiveFormsModule,
  ],
  template: `
    <h2 mat-dialog-title>Importer des enseignants fictifs</h2>
    <form [formGroup]="formulaire" (ngSubmit)="importer()">
      <mat-dialog-content>
        <p>
          Identités inventées par l'API publique randomuser.me. Grade, statut, spécialité et
          disponibilités sont tirés au sort parmi vos données.
        </p>
        <div class="champs">
          <mat-form-field>
            <mat-label>Nombre</mat-label>
            <input matInput type="number" min="1" max="100" formControlName="nombre" required />
            <mat-error>Entre 1 et 100</mat-error>
          </mat-form-field>
          <mat-form-field>
            <mat-label>Département</mat-label>
            <mat-select formControlName="departementId" required>
              @for (d of departements.value(); track d.id) {
                <mat-option [value]="d.id">{{ d.nom }}</mat-option>
              }
            </mat-select>
            <mat-error>Choix obligatoire</mat-error>
          </mat-form-field>
        </div>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button matButton type="button" mat-dialog-close>Annuler</button>
        <button matButton="filled" [disabled]="enCours()">
          {{ enCours() ? 'Import en cours…' : 'Importer' }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
})
export class ImportEnseignants {
  private readonly http = inject(HttpClient);
  private readonly notifications = inject(Notifications);
  private readonly fenetre = inject(MatDialogRef<ImportEnseignants, boolean>);
  protected readonly departements = lectureApi<{ id: number; nom: string }[]>(
    () => '/api/departements',
    [],
  );
  protected readonly enCours = signal(false);
  protected readonly formulaire = new FormGroup({
    nombre: new FormControl(20, [
      Validators.required,
      Validators.min(1),
      Validators.max(100),
      Validators.pattern(/^\d+$/),
    ]),
    departementId: new FormControl<number | null>(null, Validators.required),
  });

  protected async importer() {
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      return;
    }
    this.enCours.set(true);
    try {
      const { importes, ignores } = await firstValueFrom(
        this.http.post<{ importes: number; ignores: number }>(
          '/api/imports/enseignants',
          this.formulaire.getRawValue(),
        ),
      );
      this.notifications.succes(
        `${importes} enseignant(s) importé(s)` +
          (ignores ? `, ${ignores} déjà présent(s) et ignoré(s).` : '.'),
      );
      this.fenetre.close(true);
    } catch {
      // Message déjà affiché par l'intercepteur.
    } finally {
      this.enCours.set(false);
    }
  }
}
