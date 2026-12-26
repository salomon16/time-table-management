package edu.ipsas.edt.web;

import edu.ipsas.edt.model.Groupe;
import edu.ipsas.edt.model.Niveau;
import edu.ipsas.edt.repository.GroupeRepository;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/groupes")
public class GroupeController extends CrudController<Groupe, GroupeController.Dto> {

    public record Dto(
            Long id,
            @NotBlank @Size(max = 255) String nom,
            @Size(max = 50) String abbreviation,
            @NotNull Long niveauId,
            String niveau,
            String parcours) {
    }

    GroupeController(GroupeRepository repository, References references) {
        super(repository, references, Groupe::new, Sort.by("nom"));
    }

    @Override
    protected Dto toDto(Groupe e) {
        return new Dto(e.getId(), e.getNom(), e.getAbbreviation(), e.getNiveau().getId(), e.getNiveau().getNom(),
                e.getNiveau().getParcours().getNom());
    }

    @Override
    protected void apply(Dto dto, Groupe e) {
        e.setNom(dto.nom());
        e.setAbbreviation(dto.abbreviation());
        e.setNiveau(ref(Niveau.class, dto.niveauId()));
    }
}
