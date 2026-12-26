export const JOURS = [
  'LUNDI',
  'MARDI',
  'MERCREDI',
  'JEUDI',
  'VENDREDI',
  'SAMEDI',
  'DIMANCHE',
] as const;
export type Jour = (typeof JOURS)[number];

export const libelleJour = (jour: Jour) => jour[0] + jour.slice(1).toLowerCase();

export interface Creneau {
  id: number;
  ordre: number;
  libelle: string;
}

export interface CreneauJour {
  jour: Jour;
  creneauId: number;
}

export interface Matiere {
  id: number;
  nom: string;
  type: string;
  volumeCours: number | null;
  volumeTd: number | null;
  volumeTp: number | null;
  credit: number | null;
  coefficient: number | null;
  uniteId: number;
  unite: string;
}

export interface PlanEtude {
  id: number;
  parcours: string;
  semestre: number;
  matiereIds: number[];
}

export interface Emploi {
  id: number;
  anneeId: number;
  annee: string;
  semestreId: number;
  semestre: number;
  groupeId: number;
  groupe: string;
  parcours: string;
  dateDebut: string;
  dateFin: string;
  jours: Jour[];
}

export interface Seance {
  id: number;
  jour: Jour;
  creneauId: number;
  matiereId: number;
  matiere: string;
  type: string;
  enseignantId: number | null;
  enseignant: string | null;
  salleId: number | null;
  salle: string | null;
}

/** Listes vides : l'enseignant n'a exprimé aucune contrainte. */
export interface EnseignantChoix {
  id: number;
  nom: string;
  disponibilites: CreneauJour[];
  matiereIds: number[];
}

export interface Palette {
  matieres: { id: number; nom: string; type: string }[];
  enseignants: EnseignantChoix[];
  salles: { id: number; numero: string; capacite: number | null; type: string | null }[];
}
