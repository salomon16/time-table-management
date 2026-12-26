package edu.ipsas.edt.repository;

import edu.ipsas.edt.model.Enseignant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EnseignantRepository extends JpaRepository<Enseignant, Long> {
    List<Enseignant> findDistinctByDepartementsIdOrderByNomAscPrenomAsc(Long departementId);

    boolean existsByEmailIgnoreCaseOrCin(String email, String cin);
}
