package edu.ipsas.edt.web;

import edu.ipsas.edt.model.Departement;
import edu.ipsas.edt.model.Salle;
import edu.ipsas.edt.model.TypeSalle;
import edu.ipsas.edt.repository.SalleRepository;
import jakarta.validation.constraints.*;
import java.util.List;
import java.util.Set;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/salles")
public class SalleController extends CrudController<Salle, SalleController.Dto> {

    public record Dto(
            Long id,
            @NotBlank @Size(max = 50) String numero,
            @PositiveOrZero Integer capacite,
            boolean disponible,
            Long typeSalleId,
            String typeSalle,
            @NotNull Set<Long> departementIds,
            List<String> departements) {
    }

    SalleController(SalleRepository repository, References references) {
        super(repository, references, Salle::new, Sort.by("numero"));
    }

    @Override
    protected Dto toDto(Salle e) {
        return new Dto(e.getId(), e.getNumero(), e.getCapacite(), e.isDisponible(),
                val(e.getTypeSalle(), TypeSalle::getId), val(e.getTypeSalle(), TypeSalle::getNom),
                ids(e.getDepartements(), Departement::getId), noms(e.getDepartements(), Departement::getNom));
    }

    @Override
    protected void apply(Dto dto, Salle e) {
        e.setNumero(dto.numero());
        e.setCapacite(dto.capacite());
        e.setDisponible(dto.disponible());
        e.setTypeSalle(ref(TypeSalle.class, dto.typeSalleId()));
        e.setDepartements(refs(Departement.class, dto.departementIds()));
    }
}
