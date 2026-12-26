package edu.ipsas.edt.web;

import jakarta.persistence.EntityManager;
import java.util.Collection;
import java.util.HashSet;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** Convertit les identifiants reçus par l'API en entités. */
@Component
@RequiredArgsConstructor
public class References {
    private final EntityManager em;

    public <T> T ref(Class<T> type, Long id) {
        if (id == null) {
            return null;
        }
        T entite = em.find(type, id);
        if (entite == null) {
            throw ApiException.invalide("Référence inconnue : " + type.getSimpleName() + " " + id + ".");
        }
        return entite;
    }

    public <T> Set<T> refs(Class<T> type, Collection<Long> ids) {
        Set<T> entites = new HashSet<>();
        ids.forEach(id -> entites.add(ref(type, id)));
        return entites;
    }
}
