package edu.ipsas.edt.web;

import edu.ipsas.edt.model.AnneeAcademique;
import edu.ipsas.edt.repository.AnneeAcademiqueRepository;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/annees")
public class AnneeAcademiqueController extends CrudController<AnneeAcademique, AnneeAcademiqueController.Dto> {

    public record Dto(
            Long id,
            @NotNull @Min(2010) Integer debutAnnee,
            @NotNull @Min(2010) Integer finAnnee) {
    }

    AnneeAcademiqueController(AnneeAcademiqueRepository repository, References references) {
        super(repository, references, AnneeAcademique::new, Sort.by("debutAnnee"));
    }

    @Override
    protected Dto toDto(AnneeAcademique e) {
        return new Dto(e.getId(), e.getDebutAnnee(), e.getFinAnnee());
    }

    @Override
    protected void apply(Dto dto, AnneeAcademique e) {
        if (dto.finAnnee() <= dto.debutAnnee()) {
            throw ApiException.invalide("L'année de fin doit suivre l'année de début.");
        }
        e.setDebutAnnee(dto.debutAnnee());
        e.setFinAnnee(dto.finAnnee());
    }
}
