package edu.ipsas.edt.web;

import edu.ipsas.edt.model.Cursus;
import edu.ipsas.edt.model.Parcours;
import edu.ipsas.edt.repository.ParcoursRepository;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/parcours")
public class ParcoursController extends CrudController<Parcours, ParcoursController.Dto> {

    public record Dto(
            Long id,
            @NotBlank @Size(max = 255) String nom,
            @Size(max = 50) String abbreviation,
            @NotNull Long cursusId,
            String cursus,
            String departement) {
    }

    ParcoursController(ParcoursRepository repository, References references) {
        super(repository, references, Parcours::new, Sort.by("nom"));
    }

    @Override
    protected Dto toDto(Parcours e) {
        return new Dto(e.getId(), e.getNom(), e.getAbbreviation(), e.getCursus().getId(), e.getCursus().getNom(),
                e.getCursus().getDepartement().getNom());
    }

    @Override
    protected void apply(Dto dto, Parcours e) {
        e.setNom(dto.nom());
        e.setAbbreviation(dto.abbreviation());
        e.setCursus(ref(Cursus.class, dto.cursusId()));
    }
}
