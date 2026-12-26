-- Données fictives pour découvrir l'application.
insert into etablissement (id, nom, abbreviation, adresse) values (1, 'Institut de démonstration', 'IDEMO', '1 rue de l''Exemple');
insert into departement (id, nom, etablissement_id) values (1, 'Informatique', 1), (2, 'Gestion', 1);
insert into cursus (id, nom, departement_id) values (1, 'Licence Appliquée', 1), (2, 'Licence Administration des Affaires', 2);
insert into parcours (id, nom, abbreviation, cursus_id) values
  (1, 'Développement des systèmes d''information', 'DSI', 1), (2, 'Comptabilité et finance', 'CF', 2);
insert into niveau (id, nom, abbreviation, parcours_id) values
  (1, 'Première année', 'L1', 1), (2, 'Deuxième année', 'L2', 1), (3, 'Première année', 'L1', 2);
insert into groupe (id, nom, abbreviation, niveau_id) values
  (1, 'DSI 1 - Groupe A', 'DSI1-A', 1), (2, 'DSI 1 - Groupe B', 'DSI1-B', 1), (3, 'CF 1 - Groupe A', 'CF1-A', 3);
insert into semestre (id, numero) values (1, 1), (2, 2), (3, 3), (4, 4);
insert into annee_academique (id, debut_annee, fin_annee) values (1, 2026, 2027);
insert into creneau (id, ordre, libelle) values
  (1, 1, '08:30 - 10:00'), (2, 2, '10:15 - 11:45'), (3, 3, '13:00 - 14:30'), (4, 4, '14:45 - 16:15');
insert into unite (id, nom) values (1, 'Programmation'), (2, 'Systèmes et réseaux'), (3, 'Gestion');
insert into matiere (id, nom, type, nombre_heure, volume_cours, volume_td, volume_tp, credit, coefficient, unite_id) values
  (1, 'Algorithmique', 'Cours', 45, 30, 15, 0, 4, 2, 1),
  (2, 'Programmation Java', 'TP', 45, 15, 0, 30, 4, 2, 1),
  (3, 'Bases de données', 'Cours', 42, 21, 21, 0, 3, 2, 1),
  (4, 'Systèmes d''exploitation', 'Cours', 30, 20, 10, 0, 3, 1, 2),
  (5, 'Réseaux', 'TP', 30, 10, 0, 20, 3, 1, 2),
  (6, 'Comptabilité générale', 'Cours', 45, 30, 15, 0, 4, 2, 3);
insert into plan_etude (id, semestre_id, parcours_id) values (1, 1, 1), (2, 1, 2);
insert into plan_etude_matiere (plan_etude_id, matiere_id) values (1, 1), (1, 2), (1, 3), (1, 4), (1, 5), (2, 3), (2, 6);
insert into grade (id, nom) values (1, 'Assistant'), (2, 'Maître assistant'), (3, 'Professeur');
insert into statut (id, nom) values (1, 'Permanent'), (2, 'Vacataire');
insert into enseignant (id, nom, prenom, cin, adresse, telephone_mobile, email, specialite, grade_id, statut_id) values
  (1, 'Alpha', 'Camille', '00000001', null, null, 'camille.alpha@example.org', 'Programmation', 2, 1),
  (2, 'Bravo', 'Sacha', '00000002', null, null, 'sacha.bravo@example.org', 'Réseaux', 1, 1),
  (3, 'Charlie', 'Noa', '00000003', null, null, 'noa.charlie@example.org', 'Bases de données', 3, 2);
insert into enseignant_departement (enseignant_id, departement_id) values (1, 1), (2, 1), (3, 1), (3, 2);
insert into disponibilite (enseignant_id, jour, creneau_id) values
  (2, 'LUNDI', 1), (2, 'LUNDI', 2), (2, 'MARDI', 1), (2, 'MARDI', 2), (2, 'JEUDI', 3), (2, 'JEUDI', 4);
insert into voeu_matiere (enseignant_id, matiere_id) values (1, 1), (1, 2), (2, 4), (2, 5);
insert into salle (id, numero, capacite, disponible, type_salle_id) values
  (1, 'A101', 60, true, (select id from type_salle where nom = 'Cours')),
  (2, 'A102', 40, true, (select id from type_salle where nom = 'Cours')),
  (3, 'Labo 1', 24, true, (select id from type_salle where nom = 'Travaux pratiques'));
insert into salle_departement (salle_id, departement_id) values (1, 1), (1, 2), (2, 1), (3, 1);
insert into ressource (id, nom, salle_id) values (1, 'Vidéoprojecteur', 1), (2, '24 postes informatiques', 3);
insert into emploi (id, annee_id, semestre_id, groupe_id, date_debut, date_fin) values
  (1, 1, 1, 1, '2026-09-14', '2027-01-16'), (2, 1, 1, 2, '2026-09-14', '2027-01-16');
insert into emploi_jour (emploi_id, jour) values
  (1, 'LUNDI'), (1, 'MARDI'), (1, 'MERCREDI'), (1, 'JEUDI'), (1, 'VENDREDI'),
  (2, 'LUNDI'), (2, 'MARDI'), (2, 'MERCREDI'), (2, 'JEUDI'), (2, 'VENDREDI');
insert into seance (emploi_id, jour, creneau_id, matiere_id, enseignant_id, salle_id) values
  (1, 'LUNDI', 1, 1, 1, 1), (1, 'LUNDI', 2, 5, 2, 3), (1, 'MARDI', 1, 2, 1, 3), (1, 'MERCREDI', 3, 3, 3, 1);

alter table etablissement alter column id restart with 100;
alter table departement alter column id restart with 100;
alter table cursus alter column id restart with 100;
alter table parcours alter column id restart with 100;
alter table niveau alter column id restart with 100;
alter table groupe alter column id restart with 100;
alter table semestre alter column id restart with 100;
alter table annee_academique alter column id restart with 100;
alter table creneau alter column id restart with 100;
alter table unite alter column id restart with 100;
alter table matiere alter column id restart with 100;
alter table plan_etude alter column id restart with 100;
alter table grade alter column id restart with 100;
alter table statut alter column id restart with 100;
alter table enseignant alter column id restart with 100;
alter table salle alter column id restart with 100;
alter table ressource alter column id restart with 100;
alter table emploi alter column id restart with 100;
