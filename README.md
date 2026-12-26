# EDT-Manager

Gestion des emplois du temps universitaires. Projet de fin d'études, écrit en 2015 avec Java EE
(EJB, JSF, PrimeFaces) et migré vers Angular et Spring Boot.

| Dossier | Contenu |
| --- | --- |
| `frontend/` | Interface Angular 22 et Angular Material, thèmes clair et sombre |
| `backend/` | API REST Spring Boot 4 (Java 21), JPA, Flyway, PostgreSQL |
| `time-table-management-*`, `pom.xml` | Ancienne application Java EE, conservée comme référence |

## Démarrer en développement

Prérequis : Java 21, Maven, Node.js 22.22.3 ou plus récent (branche 22), ou 24.15 et plus.

Dans un premier terminal, l'API avec une base en mémoire et des données d'exemple :

```bash
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

Dans un second terminal, l'interface :

```bash
cd frontend
npm install
npm start
```

Ouvrir <http://localhost:4200> et se connecter avec `admin` / `admin1234`. Avec le profil `dev`, les
données sont perdues à chaque arrêt.

## Utiliser PostgreSQL

```bash
docker compose up -d
cd backend
EDT_ADMIN_PASSWORD='un mot de passe solide' mvn spring-boot:run
```

Flyway crée les tables au premier démarrage. Pour charger les données d'exemple, démarrer une fois avec
le profil `demo`, avant toute saisie (le compte administrateur peut déjà exister). Sous PowerShell :

```powershell
mvn spring-boot:run "-Dspring-boot.run.profiles=demo"
```

Les données restent ensuite dans la base, avec ou sans ce profil.

| Variable | Rôle | Défaut |
| --- | --- | --- |
| `EDT_DB_URL` | Adresse JDBC | `jdbc:postgresql://localhost:5432/edt` |
| `EDT_DB_USER`, `EDT_DB_PASSWORD` | Compte PostgreSQL | `edt` / `edt` |
| `EDT_ADMIN_LOGIN` | Premier administrateur | `admin` |
| `EDT_ADMIN_PASSWORD` | Son mot de passe | aléatoire, affiché dans les journaux |
| `EDT_ADMIN_RESET` | `true` : redéfinit ce mot de passe au démarrage | `false` |

Le compte administrateur n'est créé que si la base ne contient aucun utilisateur : ensuite,
`EDT_ADMIN_PASSWORD` seul ne change rien. Mot de passe oublié, sous PowerShell :

```powershell
$env:EDT_ADMIN_RESET='true'; $env:EDT_ADMIN_PASSWORD='nouveau-mot-de-passe'; mvn spring-boot:run
```

Une fois connecté, arrêter le backend, puis retirer la variable avant de le relancer :
`Remove-Item Env:EDT_ADMIN_RESET`.

## Produire un seul fichier à déployer

```bash
cd frontend && npm install && npm run build
cd ../backend && mvn package
java -jar target/edt.jar
```

Le jar contient l'API et l'interface, sur le port 8080. En production, le placer derrière un proxy
HTTPS et définir `SERVER_SERVLET_SESSION_COOKIE_SECURE=true`.

## Tests

```bash
cd backend && mvn test
```

## Importer des enseignants fictifs

Sur l'écran Enseignants, un administrateur dispose d'un bouton « Importer ». Il crée jusqu'à 100
enseignants fictifs à partir de l'API publique [randomuser.me](https://randomuser.me), appelée par le
backend. Le grade, le statut, la spécialité et les disponibilités sont tirés au sort parmi les données
déjà saisies. Leur CIN commence par `FICTIF-`, ce qui permet de les retrouver avec la recherche par
« example.com » ou « FICTIF ». La propriété `edt.import.enseignants-url` change l'adresse de l'API.

## Règles de placement d'une séance

Une séance est refusée, avec toutes les raisons affichées, si :

- le groupe a déjà une séance à ce moment, ou un autre emploi du temps sur la même période ;
- l'enseignant ou la salle est déjà pris par un autre groupe, sur des périodes qui se chevauchent ;
- la matière n'est pas au plan d'étude du parcours pour ce semestre ;
- l'enseignant a déclaré des disponibilités qui n'incluent pas ce moment ;
- l'enseignant a exprimé des vœux qui n'incluent pas cette matière ;
- la salle est marquée indisponible, ou le jour ne fait pas partie de l'emploi du temps.

Un enseignant qui n'a déclaré ni disponibilité ni vœu peut être placé partout. Déplacer une séance
sur une case occupée échange les deux séances.

## Correspondance avec l'ancienne application

| Java EE | Aujourd'hui |
| --- | --- |
| Entités `model/` et tables de liaison en double | Entités JPA avec clés étrangères simples, schéma dans `db/migration` |
| DAO, helpers et services EJB | Repositories Spring Data, `CrudController`, `EmploiService` |
| Pages JSF `ajouter.xhtml` / `lister.xhtml` | Un écran générique décrit dans `frontend/src/app/crud/ressources.ts` |
| Assistant `emploi/ajouter.xhtml` | `frontend/src/app/emplois/` |
| Identifiants en clair dans `security.xml` | Table `utilisateur`, mots de passe hachés, rôles ADMIN et USER |
| Exports Excel et PDF des enseignants | Export CSV et impression PDF sur toutes les listes |

Pour ajouter un écran de gestion : une migration, une entité, un repository, un contrôleur qui étend
`CrudController`, puis une entrée dans `ressources.ts`.
