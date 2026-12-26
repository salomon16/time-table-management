package edu.ipsas.edt.web;

import edu.ipsas.edt.model.Unite;
import edu.ipsas.edt.repository.UniteRepository;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/unites")
public class UniteController extends CrudController<Unite, UniteController.Dto> {

    public record Dto(
            Long id,
            @NotBlank @Size(max = 255) String nom) {
    }

    UniteController(UniteRepository repository, References references) {
        super(repository, references, Unite::new, Sort.by("nom"));
    }

    @Override
    protected Dto toDto(Unite e) {
        return new Dto(e.getId(), e.getNom());
    }

    @Override
    protected void apply(Dto dto, Unite e) {
        e.setNom(dto.nom());
    }
}
