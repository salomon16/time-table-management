package edu.ipsas.edt.security;

import edu.ipsas.edt.model.Role;
import edu.ipsas.edt.model.Utilisateur;
import edu.ipsas.edt.repository.UtilisateurRepository;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Crée le premier compte administrateur quand la base ne contient aucun utilisateur. */
@Component
class AdminInitializer implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(AdminInitializer.class);
    private final UtilisateurRepository utilisateurs;
    private final PasswordEncoder encoder;
    private final String login;
    private final String motDePasse;

    AdminInitializer(UtilisateurRepository utilisateurs, PasswordEncoder encoder,
            @Value("${edt.admin.login}") String login, @Value("${edt.admin.password}") String motDePasse) {
        this.utilisateurs = utilisateurs;
        this.encoder = encoder;
        this.login = login;
        this.motDePasse = motDePasse;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (utilisateurs.count() > 0) {
            return;
        }
        String initial = motDePasse;
        if (initial.isBlank()) {
            initial = UUID.randomUUID().toString();
            log.warn("Compte « {} » créé avec le mot de passe {} : changez-le après la première connexion.", login, initial);
        }
        Utilisateur admin = new Utilisateur();
        admin.setNom("Principal");
        admin.setPrenom("Administrateur");
        admin.setLogin(login);
        admin.setMotDePasse(encoder.encode(initial));
        admin.setRole(Role.ADMIN);
        admin.setActif(true);
        utilisateurs.save(admin);
    }
}
