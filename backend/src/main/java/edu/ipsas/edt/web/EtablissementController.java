package edu.ipsas.edt.web;

import edu.ipsas.edt.model.Etablissement;
import edu.ipsas.edt.repository.EtablissementRepository;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/etablissements")
public class EtablissementController extends CrudController<Etablissement, EtablissementController.Dto> {

    public record Dto(
            Long id,
            @NotBlank @Size(max = 255) String nom,
            @Size(max = 50) String abbreviation,
            @Size(max = 255) String adresse) {
    }

    EtablissementController(EtablissementRepository repository, References references) {
        super(repository, references, Etablissement::new, Sort.by("nom"));
    }

    @Override
    protected Dto toDto(Etablissement e) {
        return new Dto(e.getId(), e.getNom(), e.getAbbreviation(), e.getAdresse());
    }

    @Override
    protected void apply(Dto dto, Etablissement e) {
        e.setNom(dto.nom());
        e.setAbbreviation(dto.abbreviation());
        e.setAdresse(dto.adresse());
    }
}
