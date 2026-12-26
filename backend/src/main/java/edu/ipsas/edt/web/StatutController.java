package edu.ipsas.edt.web;

import edu.ipsas.edt.model.Statut;
import edu.ipsas.edt.repository.StatutRepository;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/statuts")
public class StatutController extends CrudController<Statut, StatutController.Dto> {

    public record Dto(
            Long id,
            @NotBlank @Size(max = 255) String nom) {
    }

    StatutController(StatutRepository repository, References references) {
        super(repository, references, Statut::new, Sort.by("nom"));
    }

    @Override
    protected Dto toDto(Statut e) {
        return new Dto(e.getId(), e.getNom());
    }

    @Override
    protected void apply(Dto dto, Statut e) {
        e.setNom(dto.nom());
    }
}
