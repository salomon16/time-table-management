import { HttpClient } from '@angular/common/http';
import { Component, ElementRef, inject, output, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Emploi, JOURS, Jour, libelleJour } from '../core/modeles';

interface Groupe {
  id: number;
  nom: string;
  parcours: string;
}

@Component({
  selector: 'app-formulaire-emploi',
  imports: [ReactiveFormsModule],
  template: `
    <dialog #fenetre>
      <form [formGroup]="formulaire" (ngSubmit)="enregistrer()">
        <h2>{{ emploi() ? 'Modifier' : 'Créer' }} un emploi du temps</h2>
        <div class="champs">
          <label>
            Année universitaire *
            <select formControlName="anneeId">
              <option [ngValue]="null">Choisir…</option>
              @for (a of annees(); track a.id) {
                <option [ngValue]="a.id">{{ a.debutAnnee }}-{{ a.finAnnee }}</option>
              }
            </select>
          </label>
          <label>
            Semestre *
            <select formControlName="semestreId">
              <option [ngValue]="null">Choisir…</option>
              @for (s of semestres(); track s.id) {
                <option [ngValue]="s.id">Semestre {{ s.numero }}</option>
              }
            </select>
          </label>
          <label class="large">
            Groupe *
            <select formControlName="groupeId">
              <option [ngValue]="null">Choisir…</option>
              @for (g of groupes(); track g.id) {
                <option [ngValue]="g.id">{{ g.nom }} – {{ g.parcours }}</option>
              }
            </select>
          </label>
          <label>Du * <input type="date" formControlName="dateDebut" /></label>
          <label>Au * <input type="date" formControlName="dateFin" /></label>
          <fieldset class="large">
            <legend>Jours *</legend>
            @for (j of jours; track j) {
              <label class="case">
                <input
                  type="checkbox"
                  [checked]="formulaire.controls.jours.value.includes(j)"
                  (change)="basculer(j)"
                />
                {{ libelleJour(j) }}
              </label>
            }
          </fieldset>
        </div>
        <div class="actions">
          <button type="button" (click)="fermer()">Annuler</button>
          <button class="principal" [disabled]="formulaire.invalid || enCours()">
            Enregistrer
          </button>
        </div>
      </form>
    </dialog>
  `,
})
export class FormulaireEmploi {
  readonly enregistre = output<Emploi>();

  private readonly http = inject(HttpClient);
  private readonly fenetre = viewChild.required<ElementRef<HTMLDialogElement>>('fenetre');
  protected readonly jours = JOURS;
  protected readonly libelleJour = libelleJour;
  protected readonly emploi = signal<Emploi | null>(null);
  protected readonly enCours = signal(false);
  protected readonly annees = signal<{ id: number; debutAnnee: number; finAnnee: number }[]>([]);
  protected readonly semestres = signal<{ id: number; numero: number }[]>([]);
  protected readonly groupes = signal<Groupe[]>([]);

  protected readonly formulaire = new FormGroup({
    anneeId: new FormControl<number | null>(null, Validators.required),
    semestreId: new FormControl<number | null>(null, Validators.required),
    groupeId: new FormControl<number | null>(null, Validators.required),
    dateDebut: new FormControl<string | null>(null, Validators.required),
    dateFin: new FormControl<string | null>(null, Validators.required),
    jours: new FormControl<Jour[]>([], { nonNullable: true, validators: Validators.required }),
  });

  async ouvrir(emploi: Emploi | null) {
    const lire = <T>(chemin: string) => firstValueFrom(this.http.get<T>(`/api/${chemin}`));
    const [annees, semestres, groupes] = await Promise.all([
      lire<{ id: number; debutAnnee: number; finAnnee: number }[]>('annees'),
      lire<{ id: number; numero: number }[]>('semestres'),
      lire<Groupe[]>('groupes'),
    ]);
    this.annees.set(annees);
    this.semestres.set(semestres);
    this.groupes.set(groupes);
    this.emploi.set(emploi);
    this.formulaire.reset({
      anneeId: emploi?.anneeId ?? annees.at(-1)?.id ?? null,
      semestreId: emploi?.semestreId ?? null,
      groupeId: emploi?.groupeId ?? null,
      dateDebut: emploi?.dateDebut ?? null,
      dateFin: emploi?.dateFin ?? null,
      jours: emploi?.jours ?? JOURS.slice(0, 5),
    });
    this.fenetre().nativeElement.showModal();
  }

  protected fermer() {
    this.fenetre().nativeElement.close();
  }

  protected basculer(jour: Jour) {
    const { jours } = this.formulaire.controls;
    jours.setValue(
      jours.value.includes(jour) ? jours.value.filter((j) => j !== jour) : [...jours.value, jour],
    );
  }

  protected async enregistrer() {
    const corps = this.formulaire.getRawValue();
    const emploi = this.emploi();
    this.enCours.set(true);
    try {
      const resultat = await firstValueFrom(
        emploi
          ? this.http.put<Emploi>(`/api/emplois/${emploi.id}`, corps)
          : this.http.post<Emploi>('/api/emplois', corps),
      );
      this.fermer();
      this.enregistre.emit(resultat);
    } catch {
      // Message déjà affiché par l'intercepteur.
    } finally {
      this.enCours.set(false);
    }
  }
}
