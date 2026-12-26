package edu.ipsas.edt.web;

import edu.ipsas.edt.model.*;
import edu.ipsas.edt.repository.*;
import edu.ipsas.edt.service.EmploiService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Transactional
public class EmploiController {
    private final EmploiService service;
    private final EmploiRepository emplois;
    private final SeanceRepository seances;
    private final PlanEtudeRepository plans;
    private final EnseignantRepository enseignants;
    private final SalleRepository salles;
    private final DisponibiliteRepository disponibilites;
    private final VoeuMatiereRepository voeux;

    public record EmploiDto(
            Long id,
            @NotNull Long anneeId, String annee,
            @NotNull Long semestreId, Integer semestre,
            @NotNull Long groupeId, String groupe, String parcours,
            @NotNull LocalDate dateDebut,
            @NotNull LocalDate dateFin,
            @NotEmpty Set<Jour> jours) {

        EmploiService.Parametres parametres() {
            return new EmploiService.Parametres(anneeId, semestreId, groupeId, dateDebut, dateFin, jours);
        }
    }

    public record SeanceDto(
            Long id, Jour jour, Long creneauId, Long matiereId, String matiere, String type,
            Long enseignantId, String enseignant, Long salleId, String salle) {
    }

    public record NouvelleSeance(
            @NotNull Jour jour, @NotNull Long creneauId, @NotNull Long matiereId, Long enseignantId, Long salleId) {
    }

    public record ContenuSeance(@NotNull Long matiereId, Long enseignantId, Long salleId) {
    }

    public record Deplacement(@NotNull Jour jour, @NotNull Long creneauId) {
    }

    public record MatiereChoix(Long id, String nom, String type) {
    }

    /** disponibilites ou matiereIds vide : l'enseignant n'a exprimé aucune contrainte. */
    public record EnseignantChoix(
            Long id, String nom, List<SouhaitController.CreneauJour> disponibilites, List<Long> matiereIds) {
    }

    public record SalleChoix(Long id, String numero, Integer capacite, String type) {
    }

    /** Éléments à glisser dans la grille. */
    public record Palette(List<MatiereChoix> matieres, List<EnseignantChoix> enseignants, List<SalleChoix> salles) {
    }

    @GetMapping("/emplois")
    public List<EmploiDto> lister() {
        return emplois.findAllByOrderByDateDebutDescGroupeNomAsc().stream().map(EmploiController::toDto).toList();
    }

    @GetMapping("/emplois/{id}")
    public EmploiDto lire(@PathVariable Long id) {
        return toDto(trouver(id));
    }

    @PostMapping("/emplois")
    @ResponseStatus(HttpStatus.CREATED)
    public EmploiDto creer(@Valid @RequestBody EmploiDto dto) {
        return toDto(service.creer(dto.parametres()));
    }

    @PutMapping("/emplois/{id}")
    public EmploiDto modifier(@PathVariable Long id, @Valid @RequestBody EmploiDto dto) {
        return toDto(service.modifier(id, dto.parametres()));
    }

    @DeleteMapping("/emplois/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(@PathVariable Long id) {
        service.supprimer(id);
    }

    @GetMapping("/emplois/{id}/palette")
    public Palette palette(@PathVariable Long id) {
        Emploi emploi = trouver(id);
        Parcours parcours = emploi.getGroupe().getNiveau().getParcours();
        Long departementId = parcours.getCursus().getDepartement().getId();

        List<MatiereChoix> matieres = plans.findByParcoursIdAndSemestreId(parcours.getId(), emploi.getSemestre().getId())
                .stream().flatMap(p -> p.getMatieres().stream())
                .sorted(Comparator.comparing(Matiere::getNom))
                .map(m -> new MatiereChoix(m.getId(), m.getNom(), m.getType())).toList();

        List<Enseignant> equipe = enseignants.findDistinctByDepartementsIdOrderByNomAscPrenomAsc(departementId);
        List<Long> ids = equipe.stream().map(Enseignant::getId).toList();
        Map<Long, List<SouhaitController.CreneauJour>> dispos = disponibilites.findByEnseignantIdIn(ids).stream()
                .collect(Collectors.groupingBy(d -> d.getEnseignant().getId(), Collectors.mapping(
                        d -> new SouhaitController.CreneauJour(d.getJour(), d.getCreneau().getId()), Collectors.toList())));
        Map<Long, List<Long>> souhaits = voeux.findByEnseignantIdIn(ids).stream()
                .collect(Collectors.groupingBy(v -> v.getEnseignant().getId(),
                        Collectors.mapping(v -> v.getMatiere().getId(), Collectors.toList())));

        return new Palette(matieres,
                equipe.stream().map(e -> new EnseignantChoix(e.getId(), nom(e),
                        dispos.getOrDefault(e.getId(), List.of()), souhaits.getOrDefault(e.getId(), List.of()))).toList(),
                salles.findDistinctByDepartementsIdAndDisponibleTrueOrderByNumero(departementId).stream()
                        .map(s -> new SalleChoix(s.getId(), s.getNumero(), s.getCapacite(),
                                s.getTypeSalle() == null ? null : s.getTypeSalle().getNom())).toList());
    }

    // Les opérations sur les séances renvoient la grille complète à jour.

    @GetMapping("/emplois/{id}/seances")
    public List<SeanceDto> seances(@PathVariable Long id) {
        return grille(trouver(id));
    }

    @PostMapping("/emplois/{id}/seances")
    @ResponseStatus(HttpStatus.CREATED)
    public List<SeanceDto> ajouterSeance(@PathVariable Long id, @Valid @RequestBody NouvelleSeance s) {
        return grille(service.ajouterSeance(id, s.jour(), s.creneauId(), s.matiereId(), s.enseignantId(), s.salleId()));
    }

    @PutMapping("/seances/{id}")
    public List<SeanceDto> modifierSeance(@PathVariable Long id, @Valid @RequestBody ContenuSeance s) {
        return grille(service.modifierSeance(id, s.matiereId(), s.enseignantId(), s.salleId()));
    }

    @PostMapping("/seances/{id}/deplacer")
    public List<SeanceDto> deplacerSeance(@PathVariable Long id, @Valid @RequestBody Deplacement d) {
        return grille(service.deplacerSeance(id, d.jour(), d.creneauId()));
    }

    @DeleteMapping("/seances/{id}")
    public List<SeanceDto> supprimerSeance(@PathVariable Long id) {
        return grille(service.supprimerSeance(id));
    }

    private List<SeanceDto> grille(Emploi emploi) {
        return seances.findByEmploiId(emploi.getId()).stream().map(s -> new SeanceDto(
                s.getId(), s.getJour(), s.getCreneau().getId(),
                s.getMatiere().getId(), s.getMatiere().getNom(), s.getMatiere().getType(),
                s.getEnseignant() == null ? null : s.getEnseignant().getId(),
                s.getEnseignant() == null ? null : nom(s.getEnseignant()),
                s.getSalle() == null ? null : s.getSalle().getId(),
                s.getSalle() == null ? null : s.getSalle().getNumero())).toList();
    }

    private Emploi trouver(Long id) {
        return emplois.findById(id).orElseThrow(ApiException::introuvable);
    }

    private static String nom(Enseignant e) {
        return e.getPrenom() + " " + e.getNom();
    }

    private static EmploiDto toDto(Emploi e) {
        return new EmploiDto(e.getId(),
                e.getAnnee().getId(), e.getAnnee().getDebutAnnee() + "-" + e.getAnnee().getFinAnnee(),
                e.getSemestre().getId(), e.getSemestre().getNumero(),
                e.getGroupe().getId(), e.getGroupe().getNom(), e.getGroupe().getNiveau().getParcours().getNom(),
                e.getDateDebut(), e.getDateFin(), new TreeSet<>(e.getJours()));
    }
}
