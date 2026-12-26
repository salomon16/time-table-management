package edu.ipsas.edt.web;

import edu.ipsas.edt.model.Departement;
import edu.ipsas.edt.model.Role;
import edu.ipsas.edt.model.Utilisateur;
import edu.ipsas.edt.repository.UtilisateurRepository;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Gestion des comptes, réservée aux administrateurs (voir SecurityConfig). */
@RestController
@RequestMapping("/api/utilisateurs")
public class UtilisateurController extends CrudController<Utilisateur, UtilisateurController.Dto> {
    private final PasswordEncoder passwordEncoder;

    /** motDePasse est en écriture seule : toujours null dans les réponses. */
    public record Dto(
            Long id,
            @NotBlank @Size(max = 255) String nom,
            @NotBlank @Size(max = 255) String prenom,
            @Size(max = 50) String cin,
            @Size(max = 255) String adresse,
            @Size(max = 50) String telephoneMobile,
            @Size(max = 50) String telephoneFixe,
            @Email @Size(max = 255) String email,
            @Size(max = 255) String fonction,
            @NotBlank @Size(max = 100) String login,
            @Size(min = 8, max = 72) String motDePasse,
            @NotNull Role role,
            boolean actif,
            Long departementId,
            String departement) {
    }

    UtilisateurController(UtilisateurRepository repository, References references, PasswordEncoder passwordEncoder) {
        super(repository, references, Utilisateur::new, Sort.by("nom", "prenom"));
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    protected Dto toDto(Utilisateur e) {
        return new Dto(e.getId(), e.getNom(), e.getPrenom(), e.getCin(), e.getAdresse(), e.getTelephoneMobile(),
                e.getTelephoneFixe(), e.getEmail(), e.getFonction(), e.getLogin(), null, e.getRole(), e.isActif(),
                val(e.getDepartement(), Departement::getId), val(e.getDepartement(), Departement::getNom));
    }

    @Override
    protected void apply(Dto dto, Utilisateur e) {
        if (estConnecte(e) && (dto.role() != Role.ADMIN || !dto.actif() || !dto.login().equals(e.getLogin()))) {
            throw ApiException.invalide("Vous ne pouvez pas changer votre identifiant, votre rôle ou désactiver votre compte.");
        }
        if (dto.motDePasse() != null) {
            e.setMotDePasse(passwordEncoder.encode(dto.motDePasse()));
        } else if (e.getId() == null) {
            throw ApiException.invalide("Le mot de passe est obligatoire.");
        }
        e.setNom(dto.nom());
        e.setPrenom(dto.prenom());
        e.setCin(dto.cin());
        e.setAdresse(dto.adresse());
        e.setTelephoneMobile(dto.telephoneMobile());
        e.setTelephoneFixe(dto.telephoneFixe());
        e.setEmail(dto.email());
        e.setFonction(dto.fonction());
        e.setLogin(dto.login());
        e.setRole(dto.role());
        e.setActif(dto.actif());
        e.setDepartement(ref(Departement.class, dto.departementId()));
    }

    @Override
    public void supprimer(@PathVariable Long id) {
        if (estConnecte(trouver(id))) {
            throw ApiException.invalide("Vous ne pouvez pas supprimer votre propre compte.");
        }
        super.supprimer(id);
    }

    private static boolean estConnecte(Utilisateur e) {
        return SecurityContextHolder.getContext().getAuthentication().getName().equals(e.getLogin());
    }
}
