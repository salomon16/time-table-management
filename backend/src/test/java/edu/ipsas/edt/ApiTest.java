package edu.ipsas.edt;

import static org.hamcrest.Matchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

/** Parcourt l'API avec les données d'exemple (db/demo) ; chaque test est annulé à la fin. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
class ApiTest {
    @Autowired
    MockMvc mvc;

    private ResultActions appeler(MockHttpServletRequestBuilder requete, String json) throws Exception {
        requete.with(user("admin").roles("ADMIN")).with(csrf());
        if (json != null) {
            requete.contentType(MediaType.APPLICATION_JSON).content(json);
        }
        return mvc.perform(requete);
    }

    private ResultActions placer(long emploi, String jour, long creneau, long matiere, Object enseignant, Object salle) throws Exception {
        return appeler(post("/api/emplois/" + emploi + "/seances"), """
                {"jour":"%s","creneauId":%d,"matiereId":%d,"enseignantId":%s,"salleId":%s}"""
                .formatted(jour, creneau, matiere, enseignant, salle));
    }

    private long idSeance(long emploi, String jour, long creneau) throws Exception {
        String json = appeler(get("/api/emplois/" + emploi + "/seances"), null).andReturn().getResponse().getContentAsString();
        java.util.List<Integer> ids = com.jayway.jsonpath.JsonPath.read(json,
                "$[?(@.jour=='" + jour + "' && @.creneauId==" + creneau + ")].id");
        return ids.getFirst();
    }

    // --- Sécurité ---

    @Test
    void apiFermeeSansConnexion() throws Exception {
        mvc.perform(get("/api/departements")).andExpect(status().isUnauthorized());
    }

    @Test
    void ecritureRefuseeSansJetonCsrf() throws Exception {
        mvc.perform(delete("/api/grades/1").with(user("admin").roles("ADMIN"))).andExpect(status().isForbidden());
    }

    @Test
    void connexion() throws Exception {
        mvc.perform(post("/api/auth/login").with(csrf()).param("username", "admin").param("password", "admin1234"))
                .andExpect(status().isNoContent());
        mvc.perform(post("/api/auth/login").with(csrf()).param("username", "admin").param("password", "faux"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void comptesReservesAuxAdministrateurs() throws Exception {
        mvc.perform(get("/api/utilisateurs").with(user("x").roles("USER"))).andExpect(status().isForbidden());
        mvc.perform(get("/api/departements").with(user("x").roles("USER"))).andExpect(status().isOk());
        appeler(get("/api/utilisateurs"), null).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].motDePasse").value(nullValue()));
    }

    @Test
    void adminNePeutPasSeSupprimer() throws Exception {
        String json = appeler(get("/api/utilisateurs"), null).andReturn().getResponse().getContentAsString();
        Integer id = com.jayway.jsonpath.JsonPath.read(json, "$[0].id");
        appeler(delete("/api/utilisateurs/" + id), null).andExpect(status().isBadRequest());
    }

    // --- Données de référence ---

    @Test
    void toutesLesListesRepondent() throws Exception {
        for (String chemin : new String[] {"etablissements", "departements", "cursus", "parcours", "niveaux", "groupes",
            "semestres", "annees", "creneaux", "unites", "matieres", "plans-etude", "grades", "statuts", "enseignants",
            "types-salle", "salles", "ressources", "emplois"}) {
            appeler(get("/api/" + chemin), null).andExpect(status().isOk()).andExpect(jsonPath("$").isNotEmpty());
        }
    }

    @Test
    void cycleDeVieSalle() throws Exception {
        String json = """
                {"numero":"B200","capacite":30,"disponible":true,"typeSalleId":1,"departementIds":[1,2]}""";
        String cree = appeler(post("/api/salles"), json).andExpect(status().isCreated())
                .andExpect(jsonPath("$.departements", contains("Gestion", "Informatique")))
                .andReturn().getResponse().getContentAsString();
        Integer id = com.jayway.jsonpath.JsonPath.read(cree, "$.id");
        appeler(put("/api/salles/" + id), json.replace("30", "45").replace("[1,2]", "[1]")).andExpect(status().isOk())
                .andExpect(jsonPath("$.capacite").value(45)).andExpect(jsonPath("$.departements", hasSize(1)));
        appeler(delete("/api/salles/" + id), null).andExpect(status().isNoContent());
    }

    @Test
    void saisieInvalideOuEnDouble() throws Exception {
        appeler(post("/api/grades"), "{\"nom\":\" \"}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail", startsWith("nom")));
        appeler(post("/api/cursus"), "{\"nom\":\"X\",\"departementId\":999}").andExpect(status().isBadRequest());
        appeler(post("/api/grades"), "{\"nom\":\"Assistant\"}").andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("existe déjà")));
    }

    @Test
    void disponibilitesEtVoeux() throws Exception {
        appeler(put("/api/enseignants/2/disponibilites"), "[{\"jour\":\"LUNDI\",\"creneauId\":1},{\"jour\":\"SAMEDI\",\"creneauId\":4}]")
                .andExpect(status().isOk());
        appeler(get("/api/enseignants/2/disponibilites"), null).andExpect(jsonPath("$", hasSize(2)));
        // Réseaux (5) a déjà une séance, Systèmes (4) non
        appeler(put("/api/enseignants/2/voeux"), "[4,5]").andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.matiereId==5)].affecte", contains(true)))
                .andExpect(jsonPath("$[?(@.matiereId==4)].affecte", contains(false)));
    }

    // --- Emploi du temps ---

    @Test
    void placerUneSeancePuisLaCompleter() throws Exception {
        placer(2, "VENDREDI", 1, 3, null, null).andExpect(status().isCreated()).andExpect(jsonPath("$", hasSize(1)));
        appeler(put("/api/seances/" + idSeance(2, "VENDREDI", 1)), "{\"matiereId\":3,\"enseignantId\":3,\"salleId\":2}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].enseignant").value("Noa Charlie"))
                .andExpect(jsonPath("$[0].salle").value("A102"));
    }

    @Test
    void refuseEnseignantEtSalleDejaOccupes() throws Exception {
        // Le groupe A occupe déjà l'enseignant 1 et la salle 1 le lundi au créneau 1.
        placer(2, "LUNDI", 1, 1, 1, 1).andExpect(status().isConflict())
                .andExpect(jsonPath("$.details", hasSize(2)))
                .andExpect(jsonPath("$.detail", containsString("enseigne déjà")))
                .andExpect(jsonPath("$.detail", containsString("déjà occupée")));
    }

    @Test
    void refuseCaseOccupeeJourHorsEmploiEtMatiereHorsPlan() throws Exception {
        placer(1, "LUNDI", 1, 4, null, null).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("déjà une séance")));
        placer(1, "SAMEDI", 1, 4, null, null).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("ne fait pas partie des jours")));
        placer(1, "VENDREDI", 1, 6, null, null).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("plan d'étude")));
    }

    @Test
    void refuseEnseignantIndisponibleOuSansVoeu() throws Exception {
        placer(2, "VENDREDI", 1, 4, 2, null).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("n'est pas disponible")));
        placer(2, "VENDREDI", 1, 3, 1, null).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("n'a pas demandé")));
    }

    @Test
    void deplacerPuisEchanger() throws Exception {
        long algo = idSeance(1, "LUNDI", 1);
        appeler(post("/api/seances/" + algo + "/deplacer"), "{\"jour\":\"VENDREDI\",\"creneauId\":2}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.jour=='VENDREDI' && @.creneauId==2)].matiere", contains("Algorithmique")))
                .andExpect(jsonPath("$[?(@.jour=='LUNDI' && @.creneauId==1)]", hasSize(0)));
        // Échange avec Programmation Java, le mardi au créneau 1
        appeler(post("/api/seances/" + algo + "/deplacer"), "{\"jour\":\"MARDI\",\"creneauId\":1}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(4)))
                .andExpect(jsonPath("$[?(@.jour=='MARDI' && @.creneauId==1)].matiere", contains("Algorithmique")))
                .andExpect(jsonPath("$[?(@.jour=='VENDREDI' && @.creneauId==2)].matiere", contains("Programmation Java")));
    }

    @Test
    void echangeRefuseSiUneDesDeuxSeancesEstEnConflit() throws Exception {
        // L'enseignant de Réseaux n'est pas disponible le mercredi au créneau 3.
        appeler(post("/api/seances/" + idSeance(1, "MERCREDI", 3) + "/deplacer"), "{\"jour\":\"LUNDI\",\"creneauId\":2}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("n'est pas disponible")));
    }

    @Test
    void periodesDuMemeGroupe() throws Exception {
        String json = """
                {"anneeId":1,"semestreId":1,"groupeId":1,"dateDebut":"%s","dateFin":"2027-06-01","jours":["LUNDI"]}""";
        appeler(post("/api/emplois"), json.formatted("2027-01-16")).andExpect(status().isConflict());
        String cree = appeler(post("/api/emplois"), json.formatted("2027-01-17")).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        Integer id = com.jayway.jsonpath.JsonPath.read(cree, "$.id");
        // Même enseignant, même salle, même créneau, mais périodes disjointes : autorisé.
        placer(id, "LUNDI", 1, 1, 1, 1).andExpect(status().isCreated());
    }

    @Test
    void retirerUnJourOccupeEstRefuse() throws Exception {
        appeler(put("/api/emplois/1"), """
                {"anneeId":1,"semestreId":1,"groupeId":1,"dateDebut":"2026-09-14","dateFin":"2027-01-16","jours":["LUNDI","MARDI"]}""")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("Mercredi")));
    }

    @Test
    void paletteEtSuppression() throws Exception {
        appeler(get("/api/emplois/1/palette"), null).andExpect(status().isOk())
                .andExpect(jsonPath("$.matieres", hasSize(5)))
                .andExpect(jsonPath("$.enseignants", hasSize(3)))
                .andExpect(jsonPath("$.salles", hasSize(3)));
        appeler(delete("/api/seances/" + idSeance(1, "LUNDI", 1)), null).andExpect(jsonPath("$", hasSize(3)));
        appeler(delete("/api/emplois/2"), null).andExpect(status().isNoContent());
    }
}
