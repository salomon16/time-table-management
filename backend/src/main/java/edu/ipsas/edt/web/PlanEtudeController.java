package edu.ipsas.edt.web;

import edu.ipsas.edt.model.Matiere;
import edu.ipsas.edt.model.Parcours;
import edu.ipsas.edt.model.PlanEtude;
import edu.ipsas.edt.model.Semestre;
import edu.ipsas.edt.repository.PlanEtudeRepository;
import jakarta.validation.constraints.*;
import java.util.List;
import java.util.Set;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/plans-etude")
public class PlanEtudeController extends CrudController<PlanEtude, PlanEtudeController.Dto> {

    public record Dto(
            Long id,
            @NotNull Long parcoursId,
            String parcours,
            @NotNull Long semestreId,
            Integer semestre,
            @NotEmpty Set<Long> matiereIds,
            List<String> matieres) {
    }

    PlanEtudeController(PlanEtudeRepository repository, References references) {
        super(repository, references, PlanEtude::new, Sort.by("parcours.nom", "semestre.numero"));
    }

    @Override
    protected Dto toDto(PlanEtude e) {
        return new Dto(e.getId(), e.getParcours().getId(), e.getParcours().getNom(),
                e.getSemestre().getId(), e.getSemestre().getNumero(),
                ids(e.getMatieres(), Matiere::getId), noms(e.getMatieres(), Matiere::getNom));
    }

    @Override
    protected void apply(Dto dto, PlanEtude e) {
        e.setParcours(ref(Parcours.class, dto.parcoursId()));
        e.setSemestre(ref(Semestre.class, dto.semestreId()));
        e.setMatieres(refs(Matiere.class, dto.matiereIds()));
    }
}
