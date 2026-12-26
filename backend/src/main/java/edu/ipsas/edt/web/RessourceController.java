package edu.ipsas.edt.web;

import edu.ipsas.edt.model.Ressource;
import edu.ipsas.edt.model.Salle;
import edu.ipsas.edt.repository.RessourceRepository;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ressources")
public class RessourceController extends CrudController<Ressource, RessourceController.Dto> {

    public record Dto(
            Long id,
            @NotBlank @Size(max = 255) String nom,
            Long salleId,
            String salle) {
    }

    RessourceController(RessourceRepository repository, References references) {
        super(repository, references, Ressource::new, Sort.by("nom"));
    }

    @Override
    protected Dto toDto(Ressource e) {
        return new Dto(e.getId(), e.getNom(), val(e.getSalle(), Salle::getId), val(e.getSalle(), Salle::getNumero));
    }

    @Override
    protected void apply(Dto dto, Ressource e) {
        e.setNom(dto.nom());
        e.setSalle(ref(Salle.class, dto.salleId()));
    }
}
