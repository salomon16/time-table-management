import { Component, Injectable, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-fenetre-confirmation',
  imports: [MatButton, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Confirmer la suppression</h2>
    <mat-dialog-content>{{ message }}</mat-dialog-content>
    <mat-dialog-actions align="end">
      <button matButton mat-dialog-close>Annuler</button>
      <button matButton="filled" [mat-dialog-close]="true">Supprimer</button>
    </mat-dialog-actions>
  `,
})
class FenetreConfirmation {
  protected readonly message = inject<string>(MAT_DIALOG_DATA);
}

@Injectable({ providedIn: 'root' })
export class Confirmation {
  private readonly dialogue = inject(MatDialog);

  async supprimer(message: string): Promise<boolean> {
    const fenetre = this.dialogue.open(FenetreConfirmation, {
      data: message,
      width: '26rem',
      role: 'alertdialog',
    });
    return (await firstValueFrom(fenetre.afterClosed())) === true;
  }
}
