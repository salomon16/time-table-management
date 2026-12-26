package edu.ipsas.edt;

import static org.hamcrest.Matchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

/** L'API publique est remplacée par un serveur local qui répond au même format. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
class ImportEnseignantsTest {
    private static HttpServer serveur;
    private static int statut;
    private static String requete;

    @Autowired
    MockMvc mvc;

    @DynamicPropertySource
    static void adresse(DynamicPropertyRegistry proprietes) throws Exception {
        serveur = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        serveur.createContext("/", echange -> {
            requete = echange.getRequestURI().getQuery();
            byte[] corps = """
                    {"results":[
                     {"name":{"title":"Mme","first":"Zoé","last":"Exemple"},
                      "location":{"street":{"number":12,"name":"Rue du Test"},"city":"Lyon","postcode":69001},
                      "email":"zoe.exemple@example.com","login":{"uuid":"11111111-1111-1111-1111-111111111111"},"cell":"06-00-00-00-01"},
                     {"name":{"title":"M","first":"Léo","last":"Modèle"},
                      "location":{"street":{"number":3,"name":"Place Fictive"},"city":"Lille","postcode":"59000"},
                      "email":"leo.modele@example.com","login":{"uuid":"22222222-2222-2222-2222-222222222222"},"cell":"06-00-00-00-02"}
                    ],"info":{"version":"1.4"}}""".getBytes(StandardCharsets.UTF_8);
            echange.getResponseHeaders().add("Content-Type", "application/json; charset=utf-8");
            echange.sendResponseHeaders(statut, corps.length);
            echange.getResponseBody().write(corps);
            echange.close();
        });
        serveur.start();
        proprietes.add("edt.import.enseignants-url", () -> "http://127.0.0.1:" + serveur.getAddress().getPort() + "/api/");
    }

    @AfterAll
    static void arreter() {
        serveur.stop(0);
    }

    @BeforeEach
    void apiDisponible() {
        statut = 200;
    }

    private ResultActions importer(String role, String corps) throws Exception {
        return mvc.perform(post("/api/imports/enseignants").with(user("x").roles(role)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(corps));
    }

    @Test
    void importePuisIgnoreLesDoublons() throws Exception {
        String corps = "{\"nombre\":2,\"departementId\":1}";
        importer("ADMIN", corps).andExpect(status().isOk())
                .andExpect(jsonPath("$.importes").value(2)).andExpect(jsonPath("$.ignores").value(0));
        org.assertj.core.api.Assertions.assertThat(requete).contains("results=2", "nat=fr");
        mvc.perform(get("/api/enseignants").with(user("x")))
                .andExpect(jsonPath("$[?(@.nom=='Exemple')].adresse", contains("12 Rue du Test, 69001 Lyon")))
                .andExpect(jsonPath("$[?(@.nom=='Exemple')].grade", contains(notNullValue())))
                .andExpect(jsonPath("$[?(@.nom=='Exemple')].departements[0]", contains("Informatique")));
        importer("ADMIN", corps).andExpect(jsonPath("$.importes").value(0)).andExpect(jsonPath("$.ignores").value(2));
    }

    @Test
    void refus() throws Exception {
        importer("USER", "{\"nombre\":2,\"departementId\":1}").andExpect(status().isForbidden());
        importer("ADMIN", "{\"nombre\":101,\"departementId\":1}").andExpect(status().isBadRequest());
        importer("ADMIN", "{\"nombre\":2,\"departementId\":999}").andExpect(status().isBadRequest());
    }

    @Test
    void apiEnPanne() throws Exception {
        statut = 503;
        importer("ADMIN", "{\"nombre\":2,\"departementId\":1}").andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.detail", containsString("ne répond pas")));
    }
}
