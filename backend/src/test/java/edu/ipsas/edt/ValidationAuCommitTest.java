package edu.ipsas.edt;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/** Cas qui exigent de vraies transactions, donc sans annulation automatique. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class ValidationAuCommitTest {
    @Autowired
    MockMvc mvc;

    @Test
    void suppressionDUnElementUtilise() throws Exception {
        mvc.perform(delete("/api/departements/1").with(user("admin").roles("ADMIN")).with(csrf()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("utilisé ailleurs")));
    }

    /** Deux groupes demandent la même salle au même instant : un seul doit l'obtenir. */
    @Test
    void reservationsSimultanees() throws Exception {
        CyclicBarrier depart = new CyclicBarrier(2);
        try (var executeur = Executors.newFixedThreadPool(2)) {
            var resultats = executeur.invokeAll(List.of(reserver(1, depart), reserver(2, depart)));
            assertThat(List.of(resultats.get(0).get(), resultats.get(1).get())).containsExactlyInAnyOrder(201, 409);
        } finally {
            for (int emploi : new int[] {1, 2}) {
                String json = mvc.perform(get("/api/emplois/" + emploi + "/seances").with(user("admin").roles("ADMIN")))
                        .andReturn().getResponse().getContentAsString();
                List<Integer> ids = com.jayway.jsonpath.JsonPath.read(json, "$[?(@.jour=='JEUDI' && @.creneauId==1)].id");
                for (Integer id : ids) {
                    mvc.perform(delete("/api/seances/" + id).with(user("admin").roles("ADMIN")).with(csrf()));
                }
            }
        }
    }

    private Callable<Integer> reserver(int emploi, CyclicBarrier depart) {
        return () -> {
            depart.await();
            return mvc.perform(post("/api/emplois/" + emploi + "/seances")
                            .with(user("admin").roles("ADMIN")).with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"jour\":\"JEUDI\",\"creneauId\":1,\"matiereId\":3,\"salleId\":2}"))
                    .andReturn().getResponse().getStatus();
        };
    }
}
