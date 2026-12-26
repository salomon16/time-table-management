package edu.ipsas.edt.web;

import edu.ipsas.edt.model.Niveau;
import edu.ipsas.edt.model.Parcours;
import edu.ipsas.edt.repository.NiveauRepository;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/niveaux")
public class NiveauController extends CrudController<Niveau, NiveauController.Dto> {

    public record Dto(
            Long id,
            @NotBlank @Size(max = 255) String nom,
            @Size(max = 50) String abbreviation,
            @NotNull Long parcoursId,
            String parcours) {
    }

    NiveauController(NiveauRepository repository, References references) {
        super(repository, references, Niveau::new, Sort.by("parcours.nom", "nom"));
    }

    @Override
    protected Dto toDto(Niveau e) {
        return new Dto(e.getId(), e.getNom(), e.getAbbreviation(), e.getParcours().getId(), e.getParcours().getNom());
    }

    @Override
    protected void apply(Dto dto, Niveau e) {
        e.setNom(dto.nom());
        e.setAbbreviation(dto.abbreviation());
        e.setParcours(ref(Parcours.class, dto.parcoursId()));
    }
}
