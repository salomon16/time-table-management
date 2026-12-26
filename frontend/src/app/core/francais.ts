import { Injectable } from '@angular/core';
import { NativeDateAdapter } from '@angular/material/core';
import { MatPaginatorIntl } from '@angular/material/paginator';

/** Dates saisies au format jj/mm/aaaa, semaine commençant le lundi. */
@Injectable()
export class DatesFrancaises extends NativeDateAdapter {
  override getFirstDayOfWeek() {
    return 1;
  }

  override parse(valeur: unknown): Date | null {
    if (typeof valeur !== 'string' || !valeur.trim()) {
      return null;
    }
    const [, j, m, a] = /^\s*(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\s*$/.exec(valeur) ?? [];
    const date = new Date(+a, +m - 1, +j);
    return date.getDate() === +j && date.getMonth() === +m - 1 ? date : this.invalid();
  }
}

/** Date locale vers aaaa-mm-jj, sans décalage de fuseau horaire. */
export const versIso = (d: Date) =>
  [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => `${n}`.padStart(2, '0')).join('-');

export const depuisIso = (iso: string) => new Date(`${iso}T00:00:00`);

@Injectable()
export class PaginationFrancaise extends MatPaginatorIntl {
  override itemsPerPageLabel = 'Lignes par page';
  override nextPageLabel = 'Page suivante';
  override previousPageLabel = 'Page précédente';
  override firstPageLabel = 'Première page';
  override lastPageLabel = 'Dernière page';
  override getRangeLabel = (page: number, taille: number, total: number) =>
    total
      ? `${page * taille + 1} – ${Math.min((page + 1) * taille, total)} sur ${total}`
      : '0 sur 0';
}
