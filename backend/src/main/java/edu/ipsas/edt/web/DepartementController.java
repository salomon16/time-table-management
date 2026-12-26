package edu.ipsas.edt.web;

import edu.ipsas.edt.model.Departement;
import edu.ipsas.edt.model.Etablissement;
import edu.ipsas.edt.repository.DepartementRepository;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/departements")
public class DepartementController extends CrudController<Departement, DepartementController.Dto> {

    public record Dto(
            Long id,
            @NotBlank @Size(max = 255) String nom,
            Long etablissementId,
            String etablissement) {
    }

    DepartementController(DepartementRepository repository, References references) {
        super(repository, references, Departement::new, Sort.by("nom"));
    }

    @Override
    protected Dto toDto(Departement e) {
        return new Dto(e.getId(), e.getNom(),
                val(e.getEtablissement(), Etablissement::getId), val(e.getEtablissement(), Etablissement::getNom));
    }

    @Override
    protected void apply(Dto dto, Departement e) {
        e.setNom(dto.nom());
        e.setEtablissement(ref(Etablissement.class, dto.etablissementId()));
    }
}
