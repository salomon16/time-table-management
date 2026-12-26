package edu.ipsas.edt.service;

import edu.ipsas.edt.model.*;
import edu.ipsas.edt.repository.*;
import edu.ipsas.edt.web.ApiException;
import edu.ipsas.edt.web.References;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.*;
import java.util.random.RandomGenerator;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Crée des enseignants fictifs à partir de l'API publique randomuser.me, pour les démonstrations.
 *
 * <p>L'identité vient de l'API ; grade, statut, spécialité et disponibilités sont tirés au sort
 * parmi les données déjà saisies.
 */
@Service
public class ImportEnseignantsService {
    private static final List<Jour> JOURS = List.of(Jour.LUNDI, Jour.MARDI, Jour.MERCREDI, Jour.JEUDI, Jour.VENDREDI);

    private final RestClient api;
    private final TransactionTemplate transaction;
    private final EnseignantRepository enseignants;
    private final DisponibiliteRepository disponibilites;
    private final GradeRepository grades;
    private final StatutRepository statuts;
    private final UniteRepository unites;
    private final CreneauRepository creneaux;
    private final References references;
    private final RandomGenerator hasard = RandomGenerator.getDefault();

    ImportEnseignantsService(@Value("${edt.import.enseignants-url}") String url, TransactionTemplate transaction,
            EnseignantRepository enseignants, DisponibiliteRepository disponibilites, GradeRepository grades,
            StatutRepository statuts, UniteRepository unites, CreneauRepository creneaux, References references) {
        var client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
        var requetes = new JdkClientHttpRequestFactory(client);
        requetes.setReadTimeout(Duration.ofSeconds(15));
        this.api = RestClient.builder().baseUrl(url).requestFactory(requetes).build();
        this.transaction = transaction;
        this.enseignants = enseignants;
        this.disponibilites = disponibilites;
        this.grades = grades;
        this.statuts = statuts;
        this.unites = unites;
        this.creneaux = creneaux;
        this.references = references;
    }

    public record Resultat(int importes, int ignores) {
    }

    record Reponse(List<Personne> results) {
    }

    record Personne(Nom name, Adresse location, String email, String cell, Login login) {
    }

    record Nom(String first, String last) {
    }

    /** postcode est un nombre ou un texte selon les pays. */
    record Adresse(Rue street, String city, Object postcode) {
    }

    record Rue(int number, String name) {
    }

    record Login(String uuid) {
    }

    public Resultat importer(int nombre, Long departementId) {
        List<Personne> personnes = telecharger(nombre); // hors transaction : l'API peut être lente
        return transaction.execute(etat -> enregistrer(personnes, departementId));
    }

    private List<Personne> telecharger(int nombre) {
        try {
            Reponse reponse = api.get()
                    .uri(u -> u.queryParam("results", nombre).queryParam("nat", "fr")
                            .queryParam("inc", "name,location,email,cell,login").build())
                    .retrieve().body(Reponse.class);
            if (reponse != null && reponse.results() != null) {
                return reponse.results();
            }
        } catch (RestClientException e) {
            throw ApiException.serviceExterne("L'API randomuser.me ne répond pas. Réessayez plus tard.", e);
        }
        throw ApiException.serviceExterne("L'API randomuser.me a renvoyé une réponse inattendue.", null);
    }

    private Resultat enregistrer(List<Personne> personnes, Long departementId) {
        Departement departement = references.ref(Departement.class, departementId);
        List<Grade> tousGrades = grades.findAll();
        List<Statut> tousStatuts = statuts.findAll();
        List<Unite> toutesUnites = unites.findAll();
        List<Creneau> tousCreneaux = creneaux.findAll();
        int importes = 0;
        for (Personne p : personnes) {
            String cin = "FICTIF-" + p.login().uuid().substring(0, 8);
            if (enseignants.existsByEmailIgnoreCaseOrCin(p.email(), cin)) {
                continue;
            }
            Enseignant e = new Enseignant();
            e.setNom(p.name().last());
            e.setPrenom(p.name().first());
            e.setCin(cin);
            e.setEmail(p.email());
            e.setTelephoneMobile(p.cell());
            Adresse a = p.location();
            e.setAdresse(a.street().number() + " " + a.street().name() + ", " + a.postcode() + " " + a.city());
            e.setGrade(auHasard(tousGrades));
            e.setStatut(auHasard(tousStatuts));
            Unite unite = auHasard(toutesUnites);
            e.setSpecialite(unite == null ? null : unite.getNom());
            e.getDepartements().add(departement);
            enseignants.save(e);
            ajouterDisponibilites(e, tousCreneaux);
            importes++;
        }
        return new Resultat(importes, personnes.size() - importes);
    }

    /** Environ trois moments sur quatre, du lundi au vendredi. */
    private void ajouterDisponibilites(Enseignant enseignant, List<Creneau> tousCreneaux) {
        for (Jour jour : JOURS) {
            for (Creneau creneau : tousCreneaux) {
                if (hasard.nextInt(4) > 0) {
                    Disponibilite d = new Disponibilite();
                    d.setEnseignant(enseignant);
                    d.setJour(jour);
                    d.setCreneau(creneau);
                    disponibilites.save(d);
                }
            }
        }
    }

    private <T> T auHasard(List<T> liste) {
        return liste.isEmpty() ? null : liste.get(hasard.nextInt(liste.size()));
    }
}
