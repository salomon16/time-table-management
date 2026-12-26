package edu.ipsas.edt.web;

import edu.ipsas.edt.model.*;
import edu.ipsas.edt.repository.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/** Disponibilités et vœux de matières d'un enseignant. */
@RestController
@RequestMapping("/api/enseignants/{enseignantId}")
@RequiredArgsConstructor
@Transactional
public class SouhaitController {
    private final EnseignantRepository enseignants;
    private final DisponibiliteRepository disponibilites;
    private final VoeuMatiereRepository voeux;
    private final SeanceRepository seances;
    private final References references;

    public record CreneauJour(@NotNull Jour jour, @NotNull Long creneauId) {
    }

    /** affecte : l'enseignant a au moins une séance de cette matière. */
    public record Voeu(Long matiereId, boolean affecte) {
    }

    @GetMapping("/disponibilites")
    public List<CreneauJour> disponibilites(@PathVariable Long enseignantId) {
        enseignant(enseignantId);
        return disponibilites.findByEnseignantId(enseignantId).stream()
                .map(d -> new CreneauJour(d.getJour(), d.getCreneau().getId())).toList();
    }

    @PutMapping("/disponibilites")
    public List<CreneauJour> enregistrerDisponibilites(
            @PathVariable Long enseignantId, @RequestBody Set<@Valid CreneauJour> demandes) {
        Enseignant enseignant = enseignant(enseignantId);
        disponibilites.deleteAllInBatch(disponibilites.findByEnseignantId(enseignantId));
        for (CreneauJour demande : demandes) {
            Disponibilite d = new Disponibilite();
            d.setEnseignant(enseignant);
            d.setJour(demande.jour());
            d.setCreneau(references.ref(Creneau.class, demande.creneauId()));
            disponibilites.save(d);
        }
        return List.copyOf(demandes);
    }

    @GetMapping("/voeux")
    public List<Voeu> voeux(@PathVariable Long enseignantId) {
        enseignant(enseignantId);
        Set<Long> enseignees = seances.findMatieresEnseignees(enseignantId);
        return voeux.findByEnseignantId(enseignantId).stream()
                .map(v -> v.getMatiere().getId())
                .map(id -> new Voeu(id, enseignees.contains(id))).toList();
    }

    @PutMapping("/voeux")
    public List<Voeu> enregistrerVoeux(@PathVariable Long enseignantId, @RequestBody Set<@NotNull Long> matiereIds) {
        Enseignant enseignant = enseignant(enseignantId);
        voeux.deleteAllInBatch(voeux.findByEnseignantId(enseignantId));
        for (Matiere matiere : references.refs(Matiere.class, matiereIds)) {
            VoeuMatiere v = new VoeuMatiere();
            v.setEnseignant(enseignant);
            v.setMatiere(matiere);
            voeux.save(v);
        }
        return voeux(enseignantId);
    }

    private Enseignant enseignant(Long id) {
        return enseignants.findById(id).orElseThrow(ApiException::introuvable);
    }
}
