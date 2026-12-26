package edu.ipsas.edt.web;

import edu.ipsas.edt.model.Grade;
import edu.ipsas.edt.repository.GradeRepository;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/grades")
public class GradeController extends CrudController<Grade, GradeController.Dto> {

    public record Dto(
            Long id,
            @NotBlank @Size(max = 255) String nom) {
    }

    GradeController(GradeRepository repository, References references) {
        super(repository, references, Grade::new, Sort.by("nom"));
    }

    @Override
    protected Dto toDto(Grade e) {
        return new Dto(e.getId(), e.getNom());
    }

    @Override
    protected void apply(Dto dto, Grade e) {
        e.setNom(dto.nom());
    }
}
