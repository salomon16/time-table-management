package edu.ipsas.edt.web;

import edu.ipsas.edt.model.Departement;
import edu.ipsas.edt.model.Enseignant;
import edu.ipsas.edt.model.Grade;
import edu.ipsas.edt.model.Statut;
import edu.ipsas.edt.repository.EnseignantRepository;
import jakarta.validation.constraints.*;
import java.util.List;
import java.util.Set;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/enseignants")
public class EnseignantController extends CrudController<Enseignant, EnseignantController.Dto> {

    public record Dto(
            Long id,
            @NotBlank @Size(max = 255) String nom,
            @NotBlank @Size(max = 255) String prenom,
            @NotBlank @Size(max = 50) String cin,
            @Size(max = 255) String adresse,
            @Size(max = 50) String telephoneMobile,
            @NotBlank @Email @Size(max = 255) String email,
            @Size(max = 255) String specialite,
            Long gradeId,
            String grade,
            Long statutId,
            String statut,
            @NotNull Set<Long> departementIds,
            List<String> departements) {
    }

    EnseignantController(EnseignantRepository repository, References references) {
        super(repository, references, Enseignant::new, Sort.by("nom", "prenom"));
    }

    @Override
    protected Dto toDto(Enseignant e) {
        return new Dto(e.getId(), e.getNom(), e.getPrenom(), e.getCin(), e.getAdresse(), e.getTelephoneMobile(),
                e.getEmail(), e.getSpecialite(),
                val(e.getGrade(), Grade::getId), val(e.getGrade(), Grade::getNom),
                val(e.getStatut(), Statut::getId), val(e.getStatut(), Statut::getNom),
                ids(e.getDepartements(), Departement::getId), noms(e.getDepartements(), Departement::getNom));
    }

    @Override
    protected void apply(Dto dto, Enseignant e) {
        e.setNom(dto.nom());
        e.setPrenom(dto.prenom());
        e.setCin(dto.cin());
        e.setAdresse(dto.adresse());
        e.setTelephoneMobile(dto.telephoneMobile());
        e.setEmail(dto.email());
        e.setSpecialite(dto.specialite());
        e.setGrade(ref(Grade.class, dto.gradeId()));
        e.setStatut(ref(Statut.class, dto.statutId()));
        e.setDepartements(refs(Departement.class, dto.departementIds()));
    }
}
