package edu.ipsas.edt.web;

import edu.ipsas.edt.model.Cursus;
import edu.ipsas.edt.model.Departement;
import edu.ipsas.edt.repository.CursusRepository;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/cursus")
public class CursusController extends CrudController<Cursus, CursusController.Dto> {

    public record Dto(
            Long id,
            @NotBlank @Size(max = 255) String nom,
            @NotNull Long departementId,
            String departement) {
    }

    CursusController(CursusRepository repository, References references) {
        super(repository, references, Cursus::new, Sort.by("departement.nom", "nom"));
    }

    @Override
    protected Dto toDto(Cursus e) {
        return new Dto(e.getId(), e.getNom(), e.getDepartement().getId(), e.getDepartement().getNom());
    }

    @Override
    protected void apply(Dto dto, Cursus e) {
        e.setNom(dto.nom());
        e.setDepartement(ref(Departement.class, dto.departementId()));
    }
}
