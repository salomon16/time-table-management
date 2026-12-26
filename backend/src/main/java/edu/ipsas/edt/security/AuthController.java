package edu.ipsas.edt.security;

import edu.ipsas.edt.model.Role;
import edu.ipsas.edt.model.Utilisateur;
import edu.ipsas.edt.repository.UtilisateurRepository;
import edu.ipsas.edt.web.ApiException;
import java.security.Principal;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private final UtilisateurRepository utilisateurs;

    public record Profil(String login, String nom, Role role) {
    }

    @GetMapping("/me")
    public Profil moi(Principal principal) {
        Utilisateur u = utilisateurs.findByLogin(principal.getName()).orElseThrow(ApiException::introuvable);
        return new Profil(u.getLogin(), u.getPrenom() + " " + u.getNom(), u.getRole());
    }
}
