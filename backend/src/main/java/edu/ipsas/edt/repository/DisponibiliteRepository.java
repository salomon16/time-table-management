package edu.ipsas.edt.repository;

import edu.ipsas.edt.model.Disponibilite;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DisponibiliteRepository extends JpaRepository<Disponibilite, Long> {
    List<Disponibilite> findByEnseignantId(Long enseignantId);

    List<Disponibilite> findByEnseignantIdIn(Collection<Long> enseignantIds);
}
