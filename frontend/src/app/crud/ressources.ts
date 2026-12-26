/** Description des écrans de gestion : un seul composant (PageCrud) les affiche tous. */

export type Ligne = { id: number } & Record<string, unknown>;

export interface Champ {
  cle: string;
  libelle: string;
  type?: 'texte' | 'nombre' | 'email' | 'motdepasse' | 'case' | 'choix' | 'choix-multiple';
  requis?: boolean;
  min?: number;
  pas?: number;
  defaut?: unknown;
  aide?: string;
  /** Valeurs proposées, la saisie restant libre. */
  suggestions?: string[];
  /** Choix fixes. */
  options?: { valeur: unknown; libelle: string }[];
  /** Choix lus dans une autre ressource de l'API. */
  source?: { chemin: string; libelle: (ligne: Ligne) => string };
}

export interface Ressource {
  /** Identique dans l'adresse Angular et dans l'API (/api/...). */
  chemin: string;
  titre: string;
  colonnes: [cle: string, libelle: string][];
  champs: Champ[];
  admin?: boolean;
  /** Ajoute un lien « Consulter » vers /chemin/:id. */
  detail?: boolean;
  /** Propose aux administrateurs l'import d'enseignants fictifs. */
  importFictif?: boolean;
}

const nom: Champ = { cle: 'nom', libelle: 'Nom', requis: true };
const abbreviation: Champ = { cle: 'abbreviation', libelle: 'Abréviation' };
const choix = (
  cle: string,
  libelle: string,
  chemin: string,
  texte: (l: Ligne) => string,
  requis = false,
): Champ => ({ cle, libelle, type: 'choix', requis, source: { chemin, libelle: texte } });
const parNom = (l: Ligne) => `${l['nom']}`;
const nombre = (cle: string, libelle: string): Champ => ({
  cle,
  libelle,
  type: 'nombre',
  min: 0,
  pas: 0.5,
});

const departements: Champ = {
  cle: 'departementIds',
  libelle: 'Départements',
  type: 'choix-multiple',
  source: { chemin: 'departements', libelle: parNom },
};

const identite: Champ[] = [
  nom,
  { cle: 'prenom', libelle: 'Prénom', requis: true },
  { cle: 'cin', libelle: 'CIN', requis: true },
  { cle: 'email', libelle: 'Email', type: 'email', requis: true },
  { cle: 'telephoneMobile', libelle: 'Téléphone mobile' },
  { cle: 'adresse', libelle: 'Adresse' },
];

const simple = (chemin: string, titre: string): Ressource => ({
  chemin,
  titre,
  colonnes: [['nom', 'Nom']],
  champs: [nom],
});

export const RESSOURCES: Ressource[] = [
  {
    chemin: 'etablissements',
    titre: 'Établissements',
    colonnes: [
      ['nom', 'Nom'],
      ['abbreviation', 'Abréviation'],
      ['adresse', 'Adresse'],
    ],
    champs: [nom, abbreviation, { cle: 'adresse', libelle: 'Adresse' }],
  },
  {
    chemin: 'departements',
    titre: 'Départements',
    colonnes: [
      ['nom', 'Nom'],
      ['etablissement', 'Établissement'],
    ],
    champs: [nom, choix('etablissementId', 'Établissement', 'etablissements', parNom)],
  },
  {
    chemin: 'cursus',
    titre: 'Cursus',
    colonnes: [
      ['nom', 'Cursus'],
      ['departement', 'Département'],
    ],
    champs: [
      {
        ...nom,
        suggestions: [
          'Licence Appliquée',
          'Licence Co-construite',
          'Licence Administration des Affaires',
          'Master Professionnel',
        ],
      },
      choix('departementId', 'Département', 'departements', parNom, true),
    ],
  },
  {
    chemin: 'parcours',
    titre: 'Parcours',
    colonnes: [
      ['nom', 'Parcours'],
      ['abbreviation', 'Abréviation'],
      ['cursus', 'Cursus'],
      ['departement', 'Département'],
    ],
    champs: [
      nom,
      abbreviation,
      choix('cursusId', 'Cursus', 'cursus', (l) => `${l['nom']} (${l['departement']})`, true),
    ],
  },
  {
    chemin: 'niveaux',
    titre: 'Niveaux',
    colonnes: [
      ['nom', 'Niveau'],
      ['abbreviation', 'Abréviation'],
      ['parcours', 'Parcours'],
    ],
    champs: [
      nom,
      abbreviation,
      choix('parcoursId', 'Parcours', 'parcours', (l) => `${l['nom']} (${l['departement']})`, true),
    ],
  },
  {
    chemin: 'groupes',
    titre: 'Groupes',
    colonnes: [
      ['nom', 'Groupe'],
      ['abbreviation', 'Abréviation'],
      ['niveau', 'Niveau'],
      ['parcours', 'Parcours'],
    ],
    champs: [
      nom,
      abbreviation,
      choix('niveauId', 'Niveau', 'niveaux', (l) => `${l['nom']} – ${l['parcours']}`, true),
    ],
  },
  {
    chemin: 'semestres',
    titre: 'Semestres',
    colonnes: [['numero', 'Numéro']],
    champs: [{ cle: 'numero', libelle: 'Numéro', type: 'nombre', min: 1, requis: true }],
  },
  {
    chemin: 'annees',
    titre: 'Années universitaires',
    colonnes: [
      ['debutAnnee', 'Début'],
      ['finAnnee', 'Fin'],
    ],
    champs: [
      { cle: 'debutAnnee', libelle: 'Année de début', type: 'nombre', min: 2010, requis: true },
      { cle: 'finAnnee', libelle: 'Année de fin', type: 'nombre', min: 2010, requis: true },
    ],
  },
  {
    chemin: 'creneaux',
    titre: 'Horaires',
    colonnes: [
      ['ordre', 'Ordre'],
      ['libelle', 'Libellé'],
    ],
    champs: [
      { cle: 'ordre', libelle: 'Ordre', type: 'nombre', min: 0, requis: true },
      { cle: 'libelle', libelle: 'Libellé', requis: true, aide: 'Par exemple 08:30 - 10:00' },
    ],
  },
  simple('unites', "Unités d'enseignement"),
  {
    chemin: 'matieres',
    titre: 'Matières',
    colonnes: [
      ['nom', 'Matière'],
      ['type', 'Type'],
      ['unite', 'Unité'],
      ['nombreHeure', 'Heures'],
      ['credit', 'Crédit'],
      ['coefficient', 'Coefficient'],
    ],
    champs: [
      nom,
      {
        cle: 'type',
        libelle: 'Type',
        type: 'choix',
        requis: true,
        options: [
          { valeur: 'Cours', libelle: 'Cours' },
          { valeur: 'TP', libelle: 'Travaux pratiques' },
        ],
      },
      choix('uniteId', "Unité d'enseignement", 'unites', parNom, true),
      nombre('nombreHeure', "Nombre d'heures global"),
      nombre('volumeCours', 'Volume cours (h)'),
      nombre('volumeTd', 'Volume TD (h)'),
      nombre('volumeTp', 'Volume TP (h)'),
      nombre('credit', 'Crédit'),
      { cle: 'coefficient', libelle: 'Coefficient', type: 'nombre', min: 0 },
      { cle: 'description', libelle: 'Description' },
    ],
  },
  {
    chemin: 'plans-etude',
    titre: "Plans d'étude",
    detail: true,
    colonnes: [
      ['parcours', 'Parcours'],
      ['semestre', 'Semestre'],
      ['matieres', 'Matières'],
    ],
    champs: [
      choix('parcoursId', 'Parcours', 'parcours', (l) => `${l['nom']} (${l['departement']})`, true),
      choix('semestreId', 'Semestre', 'semestres', (l) => `Semestre ${l['numero']}`, true),
      {
        cle: 'matiereIds',
        libelle: 'Matières',
        type: 'choix-multiple',
        requis: true,
        source: { chemin: 'matieres', libelle: (l) => `${l['nom']} (${l['type']})` },
      },
    ],
  },
  simple('grades', 'Grades'),
  simple('statuts', 'Statuts'),
  {
    chemin: 'enseignants',
    titre: 'Enseignants',
    importFictif: true,
    colonnes: [
      ['nom', 'Nom'],
      ['prenom', 'Prénom'],
      ['cin', 'CIN'],
      ['specialite', 'Spécialité'],
      ['grade', 'Grade'],
      ['statut', 'Statut'],
      ['telephoneMobile', 'Téléphone'],
      ['email', 'Email'],
      ['departements', 'Départements'],
    ],
    champs: [
      ...identite,
      { cle: 'specialite', libelle: 'Spécialité' },
      choix('gradeId', 'Grade', 'grades', parNom),
      choix('statutId', 'Statut', 'statuts', parNom),
      departements,
    ],
  },
  simple('types-salle', 'Types de salle'),
  {
    chemin: 'salles',
    titre: 'Salles',
    colonnes: [
      ['numero', 'Numéro'],
      ['typeSalle', 'Type'],
      ['capacite', 'Capacité'],
      ['disponible', 'Disponible'],
      ['departements', 'Départements'],
    ],
    champs: [
      { cle: 'numero', libelle: 'Numéro', requis: true },
      { cle: 'capacite', libelle: 'Capacité', type: 'nombre', min: 0 },
      choix('typeSalleId', 'Type de salle', 'types-salle', parNom),
      { cle: 'disponible', libelle: 'Disponible', type: 'case', defaut: true },
      departements,
    ],
  },
  {
    chemin: 'ressources',
    titre: 'Matériel',
    colonnes: [
      ['nom', 'Nom'],
      ['salle', 'Salle'],
    ],
    champs: [nom, choix('salleId', 'Salle', 'salles', (l) => `${l['numero']}`)],
  },
  {
    chemin: 'utilisateurs',
    titre: 'Utilisateurs',
    admin: true,
    colonnes: [
      ['login', 'Identifiant'],
      ['nom', 'Nom'],
      ['prenom', 'Prénom'],
      ['fonction', 'Fonction'],
      ['role', 'Rôle'],
      ['departement', 'Département'],
      ['actif', 'Actif'],
    ],
    champs: [
      { cle: 'login', libelle: 'Identifiant', requis: true },
      {
        cle: 'motDePasse',
        libelle: 'Mot de passe',
        type: 'motdepasse',
        aide: '8 caractères au minimum. En modification, laissez vide pour ne pas le changer.',
      },
      {
        cle: 'role',
        libelle: 'Rôle',
        type: 'choix',
        requis: true,
        defaut: 'USER',
        options: [
          { valeur: 'USER', libelle: 'Utilisateur' },
          { valeur: 'ADMIN', libelle: 'Administrateur' },
        ],
      },
      { cle: 'actif', libelle: 'Compte actif', type: 'case', defaut: true },
      nom,
      { cle: 'prenom', libelle: 'Prénom', requis: true },
      { cle: 'cin', libelle: 'CIN' },
      { cle: 'email', libelle: 'Email', type: 'email' },
      { cle: 'telephoneMobile', libelle: 'Téléphone mobile' },
      { cle: 'telephoneFixe', libelle: 'Téléphone du bureau' },
      { cle: 'fonction', libelle: 'Fonction' },
      { cle: 'adresse', libelle: 'Adresse' },
      choix('departementId', 'Département', 'departements', parNom),
    ],
  },
];
