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

/**
 * Crée le premier compte administrateur quand la base ne contient aucun utilisateur. Avec
 * edt.admin.reset=true, redonne aussi un mot de passe au compte existant.
 */
@Component
class AdminInitializer implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(AdminInitializer.class);
    private final UtilisateurRepository utilisateurs;
    private final PasswordEncoder encoder;
    private final String login;
    private final String motDePasse;
    private final boolean reinitialiser;

    AdminInitializer(UtilisateurRepository utilisateurs, PasswordEncoder encoder,
            @Value("${edt.admin.login}") String login, @Value("${edt.admin.password}") String motDePasse,
            @Value("${edt.admin.reset}") boolean reinitialiser) {
        this.utilisateurs = utilisateurs;
        this.encoder = encoder;
        this.login = login;
        this.motDePasse = motDePasse;
        this.reinitialiser = reinitialiser;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (utilisateurs.count() > 0 && !reinitialiser) {
            log.info("Des comptes existent déjà : mots de passe inchangés. Oublié ? Relancez avec EDT_ADMIN_RESET=true.");
            return;
        }
        Utilisateur admin = utilisateurs.findByLogin(login).orElseGet(this::nouveau);
        String initial = motDePasse.isBlank() ? UUID.randomUUID().toString() : motDePasse;
        admin.setMotDePasse(encoder.encode(initial));
        admin.setRole(Role.ADMIN);
        admin.setActif(true);
        utilisateurs.save(admin);
        if (motDePasse.isBlank()) {
            // Mot de passe seul sur sa ligne, pour être copié sans ponctuation.
            log.warn("Changez ce mot de passe après la connexion. Compte {}, mot de passe :\n\n    {}\n", login, initial);
        } else {
            log.info("Compte {} prêt, avec le mot de passe configuré.", login);
        }
        if (reinitialiser) {
            log.warn("Mot de passe réinitialisé : retirez EDT_ADMIN_RESET avant le prochain démarrage.");
        }
    }

    private Utilisateur nouveau() {
        Utilisateur admin = new Utilisateur();
        admin.setNom("Principal");
        admin.setPrenom("Administrateur");
        admin.setLogin(login);
        return admin;
    }
}
