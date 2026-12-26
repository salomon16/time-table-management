package edu.ipsas.edt.web;

import edu.ipsas.edt.model.Matiere;
import edu.ipsas.edt.model.Unite;
import edu.ipsas.edt.repository.MatiereRepository;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/matieres")
public class MatiereController extends CrudController<Matiere, MatiereController.Dto> {

    public record Dto(
            Long id,
            @NotBlank @Size(max = 255) String nom,
            @NotBlank @Size(max = 50) String type,
            @Size(max = 1000) String description,
            @PositiveOrZero @Digits(integer = 4, fraction = 2) BigDecimal nombreHeure,
            @PositiveOrZero @Digits(integer = 4, fraction = 2) BigDecimal volumeCours,
            @PositiveOrZero @Digits(integer = 4, fraction = 2) BigDecimal volumeTd,
            @PositiveOrZero @Digits(integer = 4, fraction = 2) BigDecimal volumeTp,
            @PositiveOrZero @Digits(integer = 4, fraction = 2) BigDecimal credit,
            @PositiveOrZero Integer coefficient,
            @NotNull Long uniteId,
            String unite) {
    }

    MatiereController(MatiereRepository repository, References references) {
        super(repository, references, Matiere::new, Sort.by("nom"));
    }

    @Override
    protected Dto toDto(Matiere e) {
        return new Dto(e.getId(), e.getNom(), e.getType(), e.getDescription(),
                e.getNombreHeure(), e.getVolumeCours(), e.getVolumeTd(), e.getVolumeTp(), e.getCredit(),
                e.getCoefficient(), e.getUnite().getId(), e.getUnite().getNom());
    }

    @Override
    protected void apply(Dto dto, Matiere e) {
        e.setNom(dto.nom());
        e.setType(dto.type());
        e.setDescription(dto.description());
        e.setNombreHeure(dto.nombreHeure());
        e.setVolumeCours(dto.volumeCours());
        e.setVolumeTd(dto.volumeTd());
        e.setVolumeTp(dto.volumeTp());
        e.setCredit(dto.credit());
        e.setCoefficient(dto.coefficient());
        e.setUnite(ref(Unite.class, dto.uniteId()));
    }
}
