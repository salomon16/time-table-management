package edu.ipsas.edt.web;

import edu.ipsas.edt.model.TypeSalle;
import edu.ipsas.edt.repository.TypeSalleRepository;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/types-salle")
public class TypeSalleController extends CrudController<TypeSalle, TypeSalleController.Dto> {

    public record Dto(
            Long id,
            @NotBlank @Size(max = 255) String nom) {
    }

    TypeSalleController(TypeSalleRepository repository, References references) {
        super(repository, references, TypeSalle::new, Sort.by("nom"));
    }

    @Override
    protected Dto toDto(TypeSalle e) {
        return new Dto(e.getId(), e.getNom());
    }

    @Override
    protected void apply(Dto dto, TypeSalle e) {
        e.setNom(dto.nom());
    }
}
