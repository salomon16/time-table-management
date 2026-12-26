package edu.ipsas.edt.web;

import edu.ipsas.edt.model.Creneau;
import edu.ipsas.edt.repository.CreneauRepository;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/creneaux")
public class CreneauController extends CrudController<Creneau, CreneauController.Dto> {

    public record Dto(
            Long id,
            @NotNull @PositiveOrZero Integer ordre,
            @NotBlank @Size(max = 100) String libelle) {
    }

    CreneauController(CreneauRepository repository, References references) {
        super(repository, references, Creneau::new, Sort.by("ordre"));
    }

    @Override
    protected Dto toDto(Creneau e) {
        return new Dto(e.getId(), e.getOrdre(), e.getLibelle());
    }

    @Override
    protected void apply(Dto dto, Creneau e) {
        e.setOrdre(dto.ordre());
        e.setLibelle(dto.libelle());
    }
}
