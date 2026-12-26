import { HttpClient } from '@angular/common/http';
import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Champ, Ligne, Ressource } from './ressources';

interface Option {
  valeur: unknown;
  libelle: string;
}

/** Fenêtre de création ou de modification, construite d'après les champs de la ressource. */
@Component({
  selector: 'app-formulaire-crud',
  imports: [ReactiveFormsModule],
  template: `
    <dialog #fenetre (close)="formulaire.set(null)">
      @if (formulaire(); as f) {
        <form [formGroup]="f" (ngSubmit)="enregistrer(f)">
          <h2>{{ ligne() ? 'Modifier' : 'Ajouter' }} – {{ ressource().titre }}</h2>
          <div class="champs">
            @for (c of ressource().champs; track c.cle) {
              @switch (c.type) {
                @case ('case') {
                  <label class="case">
                    <input type="checkbox" [formControlName]="c.cle" /> {{ c.libelle }}
                  </label>
                }
                @case ('choix') {
                  <label>
                    {{ c.libelle }}{{ c.requis ? ' *' : '' }}
                    <select [formControlName]="c.cle">
                      <option [ngValue]="null">{{ c.requis ? 'Choisir…' : 'Aucun' }}</option>
                      @for (o of options()[c.cle]; track o.valeur) {
                        <option [ngValue]="o.valeur">{{ o.libelle }}</option>
                      }
                    </select>
                  </label>
                }
                @case ('choix-multiple') {
                  <fieldset class="large">
                    <legend>{{ c.libelle }}{{ c.requis ? ' *' : '' }}</legend>
                    @for (o of options()[c.cle]; track o.valeur) {
                      <label class="case">
                        <input
                          type="checkbox"
                          [checked]="f.controls[c.cle].value.includes(o.valeur)"
                          (change)="basculer(f.controls[c.cle], o.valeur)"
                        />
                        {{ o.libelle }}
                      </label>
                    } @empty {
                      <span class="discret">Aucun choix disponible.</span>
                    }
                  </fieldset>
                }
                @case ('nombre') {
                  <label>
                    {{ c.libelle }}{{ c.requis ? ' *' : '' }}
                    <input
                      type="number"
                      [min]="c.min ?? null"
                      [step]="c.pas ?? 1"
                      [formControlName]="c.cle"
                    />
                  </label>
                }
                @default {
                  <label>
                    {{ c.libelle }}{{ c.requis ? ' *' : '' }}
                    <input
                      [type]="typeHtml(c)"
                      [formControlName]="c.cle"
                      [attr.list]="c.suggestions ? 'suggestions-' + c.cle : null"
                      [attr.autocomplete]="c.type === 'motdepasse' ? 'new-password' : 'off'"
                    />
                    @if (c.suggestions) {
                      <datalist [id]="'suggestions-' + c.cle">
                        @for (s of c.suggestions; track s) {
                          <option [value]="s"></option>
                        }
                      </datalist>
                    }
                    @if (c.aide) {
                      <small class="discret">{{ c.aide }}</small>
                    }
                  </label>
                }
              }
            }
          </div>
          <div class="actions">
            <button type="button" (click)="fermer()">Annuler</button>
            <button class="principal" [disabled]="f.invalid || enCours()">Enregistrer</button>
          </div>
        </form>
      }
    </dialog>
  `,
})
export class FormulaireCrud {
  readonly ressource = input.required<Ressource>();
  readonly enregistre = output<void>();

  private readonly http = inject(HttpClient);
  private readonly vue = inject(ChangeDetectorRef);
  private readonly fenetre = viewChild.required<ElementRef<HTMLDialogElement>>('fenetre');
  protected readonly ligne = signal<Ligne | null>(null);
  protected readonly formulaire = signal<FormGroup<Record<string, FormControl>> | null>(null);
  protected readonly options = signal<Record<string, Option[]>>({});
  protected readonly enCours = signal(false);

  async ouvrir(ligne: Ligne | null) {
    const champs = this.ressource().champs;
    this.options.set(await this.chargerOptions(champs));
    const controles: Record<string, FormControl> = {};
    for (const c of champs) {
      const vide = c.type === 'choix-multiple' ? [] : c.type === 'case' ? false : null;
      const valeur = ligne ? ligne[c.cle] : c.defaut;
      controles[c.cle] = new FormControl(valeur ?? vide, this.validateurs(c, ligne === null));
    }
    this.ligne.set(ligne);
    this.formulaire.set(new FormGroup(controles));
    this.vue.detectChanges(); // les champs doivent exister pour que la fenêtre place le focus
    this.fenetre().nativeElement.showModal();
  }

  protected fermer() {
    this.fenetre().nativeElement.close();
  }

  protected typeHtml(c: Champ) {
    return c.type === 'motdepasse' ? 'password' : c.type === 'email' ? 'email' : 'text';
  }

  protected basculer(controle: FormControl, valeur: unknown) {
    const actuel = controle.value as unknown[];
    controle.setValue(
      actuel.includes(valeur) ? actuel.filter((v) => v !== valeur) : [...actuel, valeur],
    );
  }

  protected async enregistrer(formulaire: FormGroup) {
    const corps = Object.fromEntries(
      Object.entries(formulaire.getRawValue()).map(([cle, v]) => [
        cle,
        typeof v === 'string' ? v.trim() || null : v,
      ]),
    );
    const adresse = `/api/${this.ressource().chemin}`;
    const ligne = this.ligne();
    this.enCours.set(true);
    try {
      await firstValueFrom(
        ligne ? this.http.put(`${adresse}/${ligne.id}`, corps) : this.http.post(adresse, corps),
      );
      this.fermer();
      this.enregistre.emit();
    } catch {
      // Message déjà affiché par l'intercepteur ; la saisie reste ouverte.
    } finally {
      this.enCours.set(false);
    }
  }

  private validateurs(c: Champ, creation: boolean) {
    return [
      ...(c.requis || (c.type === 'motdepasse' && creation) ? [Validators.required] : []),
      ...(c.type === 'motdepasse' ? [Validators.minLength(8)] : []),
      ...(c.type === 'email' ? [Validators.email] : []),
      ...(c.min !== undefined ? [Validators.min(c.min)] : []),
    ];
  }

  private async chargerOptions(champs: Champ[]) {
    const paires = await Promise.all(
      champs.map(async (c): Promise<[string, Option[]]> => {
        if (!c.source) {
          return [c.cle, c.options ?? []];
        }
        const { chemin, libelle } = c.source;
        const lignes = await firstValueFrom(this.http.get<Ligne[]>(`/api/${chemin}`));
        return [c.cle, lignes.map((l) => ({ valeur: l.id, libelle: libelle(l) }))];
      }),
    );
    return Object.fromEntries(paires);
  }
}
