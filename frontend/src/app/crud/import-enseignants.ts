import { HttpClient } from '@angular/common/http';
import { Component, ElementRef, inject, output, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Notifications } from '../core/notifications';

@Component({
  selector: 'app-import-enseignants',
  imports: [ReactiveFormsModule],
  template: `
    <dialog #fenetre>
      <form [formGroup]="formulaire" (ngSubmit)="importer()">
        <h2>Importer des enseignants fictifs</h2>
        <p class="discret">
          Identités inventées par l'API publique randomuser.me. Grade, statut, spécialité et
          disponibilités sont tirés au sort parmi vos données.
        </p>
        <div class="champs">
          <label>
            Nombre (100 au maximum) *
            <input type="number" min="1" max="100" formControlName="nombre" />
          </label>
          <label>
            Département *
            <select formControlName="departementId">
              <option [ngValue]="null">Choisir…</option>
              @for (d of departements(); track d.id) {
                <option [ngValue]="d.id">{{ d.nom }}</option>
              }
            </select>
          </label>
        </div>
        <div class="actions">
          <button type="button" (click)="fermer()">Annuler</button>
          <button class="principal" [disabled]="formulaire.invalid || enCours()">
            {{ enCours() ? 'Import en cours…' : 'Importer' }}
          </button>
        </div>
      </form>
    </dialog>
  `,
})
export class ImportEnseignants {
  readonly importe = output<void>();

  private readonly http = inject(HttpClient);
  private readonly notifications = inject(Notifications);
  private readonly fenetre = viewChild.required<ElementRef<HTMLDialogElement>>('fenetre');
  protected readonly departements = signal<{ id: number; nom: string }[]>([]);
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

  async ouvrir() {
    this.departements.set(
      await firstValueFrom(this.http.get<{ id: number; nom: string }[]>('/api/departements')),
    );
    this.fenetre().nativeElement.showModal();
  }

  protected fermer() {
    this.fenetre().nativeElement.close();
  }

  protected async importer() {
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
      this.fermer();
      this.importe.emit();
    } catch {
      // Message déjà affiché par l'intercepteur.
    } finally {
      this.enCours.set(false);
    }
  }
}
