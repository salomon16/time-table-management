package edu.ipsas.edt.service;

import edu.ipsas.edt.model.*;
import edu.ipsas.edt.repository.*;
import edu.ipsas.edt.web.ApiException;
import edu.ipsas.edt.web.References;
import java.time.LocalDate;
import java.util.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Création des emplois du temps et placement des séances.
 *
 * <p>Toute écriture prend d'abord le verrou de planning : les vérifications de conflit portent ainsi
 * toujours sur l'état à jour, même si plusieurs personnes travaillent en même temps.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class EmploiService {
    private final EmploiRepository emplois;
    private final SeanceRepository seances;
    private final PlanEtudeRepository plans;
    private final DisponibiliteRepository disponibilites;
    private final VoeuMatiereRepository voeux;
    private final VerrouPlanningRepository verrou;
    private final References references;

    public record Parametres(
            Long anneeId, Long semestreId, Long groupeId, LocalDate dateDebut, LocalDate dateFin, Set<Jour> jours) {
    }

    /** Ce qui est placé dans une case ; l'enseignant et la salle peuvent être ajoutés plus tard. */
    public record Contenu(Matiere matiere, Enseignant enseignant, Salle salle) {
        static Contenu de(Seance s) {
            return new Contenu(s.getMatiere(), s.getEnseignant(), s.getSalle());
        }

        void affecter(Seance s) {
            s.setMatiere(matiere);
            s.setEnseignant(enseignant);
            s.setSalle(salle);
        }
    }

    public Emploi creer(Parametres p) {
        verrou.verrouiller();
        Emploi emploi = new Emploi();
        parametrer(emploi, p);
        return emplois.save(emploi);
    }

    public Emploi modifier(Long id, Parametres p) {
        verrou.verrouiller();
        Emploi emploi = emploi(id);
        List<Seance> existantes = seances.findByEmploiId(id);
        parametrer(emploi, p);
        List<String> conflits = new ArrayList<>();
        for (Seance s : existantes) {
            conflits.addAll(conflits(emploi, s.getJour(), s.getCreneau(), Contenu.de(s)));
        }
        refuserSi(conflits);
        return emploi;
    }

    public void supprimer(Long id) {
        verrou.verrouiller();
        emplois.delete(emploi(id));
    }

    public Emploi ajouterSeance(Long emploiId, Jour jour, Long creneauId, Long matiereId, Long enseignantId, Long salleId) {
        verrou.verrouiller();
        Emploi emploi = emploi(emploiId);
        Creneau creneau = references.ref(Creneau.class, creneauId);
        Contenu contenu = contenu(matiereId, enseignantId, salleId);
        if (seances.findByEmploiIdAndJourAndCreneauId(emploiId, jour, creneauId).isPresent()) {
            throw ApiException.conflit(List.of("Le groupe a déjà une séance " + moment(jour, creneau) + "."));
        }
        refuserSi(conflits(emploi, jour, creneau, contenu));
        Seance seance = new Seance();
        seance.setEmploi(emploi);
        seance.setJour(jour);
        seance.setCreneau(creneau);
        contenu.affecter(seance);
        seances.save(seance);
        return emploi;
    }

    public Emploi modifierSeance(Long seanceId, Long matiereId, Long enseignantId, Long salleId) {
        verrou.verrouiller();
        Seance seance = seance(seanceId);
        Contenu contenu = contenu(matiereId, enseignantId, salleId);
        refuserSi(conflits(seance.getEmploi(), seance.getJour(), seance.getCreneau(), contenu));
        contenu.affecter(seance);
        return seance.getEmploi();
    }

    /** Déplace une séance ; si la case d'arrivée est occupée, les deux séances sont échangées. */
    public Emploi deplacerSeance(Long seanceId, Jour jour, Long creneauId) {
        verrou.verrouiller();
        Seance seance = seance(seanceId);
        Emploi emploi = seance.getEmploi();
        Creneau creneau = references.ref(Creneau.class, creneauId);
        Contenu deplace = Contenu.de(seance);
        List<String> conflits = new ArrayList<>(conflits(emploi, jour, creneau, deplace));

        Optional<Seance> occupante = seances.findByEmploiIdAndJourAndCreneauId(emploi.getId(), jour, creneauId);
        if (occupante.isPresent()) {
            Contenu echange = Contenu.de(occupante.get());
            conflits.addAll(conflits(emploi, seance.getJour(), seance.getCreneau(), echange));
            refuserSi(conflits);
            echange.affecter(seance);
            deplace.affecter(occupante.get());
        } else {
            refuserSi(conflits);
            seance.setJour(jour);
            seance.setCreneau(creneau);
        }
        return emploi;
    }

    public Emploi supprimerSeance(Long seanceId) {
        verrou.verrouiller();
        Seance seance = seance(seanceId);
        seances.delete(seance);
        return seance.getEmploi();
    }

    private void parametrer(Emploi emploi, Parametres p) {
        if (p.dateFin().isBefore(p.dateDebut())) {
            throw ApiException.invalide("La date de fin doit suivre la date de début.");
        }
        Long exclu = emploi.getId() == null ? -1L : emploi.getId();
        if (emplois.existeChevauchement(p.groupeId(), p.dateDebut(), p.dateFin(), exclu)) {
            throw ApiException.conflit(List.of("Ce groupe a déjà un emploi du temps sur cette période."));
        }
        emploi.setAnnee(references.ref(AnneeAcademique.class, p.anneeId()));
        emploi.setSemestre(references.ref(Semestre.class, p.semestreId()));
        emploi.setGroupe(references.ref(Groupe.class, p.groupeId()));
        emploi.setDateDebut(p.dateDebut());
        emploi.setDateFin(p.dateFin());
        emploi.getJours().retainAll(p.jours());
        emploi.getJours().addAll(p.jours());
    }

    /** Toutes les raisons qui empêchent de placer ce contenu à ce moment. */
    private List<String> conflits(Emploi emploi, Jour jour, Creneau creneau, Contenu contenu) {
        List<String> conflits = new ArrayList<>();
        String moment = moment(jour, creneau);
        Matiere matiere = contenu.matiere();
        Enseignant enseignant = contenu.enseignant();
        Salle salle = contenu.salle();

        if (!emploi.getJours().contains(jour)) {
            conflits.add(jour.libelle() + " ne fait pas partie des jours de cet emploi du temps.");
        }
        boolean auProgramme = plans
                .findByParcoursIdAndSemestreId(emploi.getGroupe().getNiveau().getParcours().getId(), emploi.getSemestre().getId())
                .map(plan -> plan.getMatieres().stream().anyMatch(m -> m.getId().equals(matiere.getId())))
                .orElse(false);
        if (!auProgramme) {
            conflits.add(matiere.getNom() + " n'est pas au plan d'étude de ce semestre.");
        }
        if (salle != null && !salle.isDisponible()) {
            conflits.add("La salle " + salle.getNumero() + " est marquée indisponible.");
        }
        if (enseignant != null) {
            String nom = enseignant.getPrenom() + " " + enseignant.getNom();
            // Un enseignant qui n'a rien déclaré est considéré comme disponible et sans préférence.
            List<Disponibilite> declarees = disponibilites.findByEnseignantId(enseignant.getId());
            if (!declarees.isEmpty() && declarees.stream()
                    .noneMatch(d -> d.getJour() == jour && d.getCreneau().getId().equals(creneau.getId()))) {
                conflits.add(nom + " n'est pas disponible " + moment + ".");
            }
            List<VoeuMatiere> souhaits = voeux.findByEnseignantId(enseignant.getId());
            if (!souhaits.isEmpty() && souhaits.stream()
                    .noneMatch(v -> v.getMatiere().getId().equals(matiere.getId()))) {
                conflits.add(nom + " n'a pas demandé la matière " + matiere.getNom() + ".");
            }
        }
        for (Seance autre : seances.findSimultanees(
                jour, creneau.getId(), emploi.getId(), emploi.getDateDebut(), emploi.getDateFin())) {
            String groupe = autre.getEmploi().getGroupe().getNom();
            if (enseignant != null && autre.getEnseignant() != null
                    && enseignant.getId().equals(autre.getEnseignant().getId())) {
                conflits.add(enseignant.getPrenom() + " " + enseignant.getNom() + " enseigne déjà au groupe "
                        + groupe + " " + moment + ".");
            }
            if (salle != null && autre.getSalle() != null && salle.getId().equals(autre.getSalle().getId())) {
                conflits.add("La salle " + salle.getNumero() + " est déjà occupée par le groupe "
                        + groupe + " " + moment + ".");
            }
        }
        return conflits;
    }

    private Contenu contenu(Long matiereId, Long enseignantId, Long salleId) {
        return new Contenu(references.ref(Matiere.class, matiereId),
                references.ref(Enseignant.class, enseignantId), references.ref(Salle.class, salleId));
    }

    private Emploi emploi(Long id) {
        return emplois.findById(id).orElseThrow(ApiException::introuvable);
    }

    private Seance seance(Long id) {
        return seances.findById(id).orElseThrow(ApiException::introuvable);
    }

    private static void refuserSi(List<String> conflits) {
        if (!conflits.isEmpty()) {
            throw ApiException.conflit(conflits.stream().distinct().toList());
        }
    }

    private static String moment(Jour jour, Creneau creneau) {
        return "le " + jour.libelle().toLowerCase() + " (" + creneau.getLibelle() + ")";
    }
}
