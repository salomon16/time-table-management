package edu.ipsas.edt.web;

import edu.ipsas.edt.model.Semestre;
import edu.ipsas.edt.repository.SemestreRepository;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/semestres")
public class SemestreController extends CrudController<Semestre, SemestreController.Dto> {

    public record Dto(
            Long id,
            @NotNull @Positive Integer numero) {
    }

    SemestreController(SemestreRepository repository, References references) {
        super(repository, references, Semestre::new, Sort.by("numero"));
    }

    @Override
    protected Dto toDto(Semestre e) {
        return new Dto(e.getId(), e.getNumero());
    }

    @Override
    protected void apply(Dto dto, Semestre e) {
        e.setNumero(dto.numero());
    }
}
