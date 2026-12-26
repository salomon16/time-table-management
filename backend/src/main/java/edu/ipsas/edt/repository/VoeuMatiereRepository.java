package edu.ipsas.edt.repository;

import edu.ipsas.edt.model.VoeuMatiere;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VoeuMatiereRepository extends JpaRepository<VoeuMatiere, Long> {
    List<VoeuMatiere> findByEnseignantId(Long enseignantId);

    List<VoeuMatiere> findByEnseignantIdIn(Collection<Long> enseignantIds);
}
