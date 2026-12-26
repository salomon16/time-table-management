/** Télécharge un fichier CSV lisible directement par Excel (UTF-8, séparateur point-virgule). */
export function telechargerCsv(nom: string, lignes: string[][]) {
  const contenu = lignes.map((l) => l.map(cellule).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF' + contenu], { type: 'text/csv' }));
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = `${nom}.csv`;
  lien.click();
  URL.revokeObjectURL(url);
}

function cellule(texte: string) {
  // Une cellule saisie comme « =... » serait exécutée comme une formule par le tableur.
  const sur = /^[=@\t\r]|^[+-](?![\d\s.]+$)/.test(texte) ? `'${texte}` : texte;
  return `"${sur.replaceAll('"', '""')}"`;
}
