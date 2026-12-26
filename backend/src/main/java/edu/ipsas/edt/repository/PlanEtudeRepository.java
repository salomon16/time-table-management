package edu.ipsas.edt.repository;

import edu.ipsas.edt.model.PlanEtude;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PlanEtudeRepository extends JpaRepository<PlanEtude, Long> {
    Optional<PlanEtude> findByParcoursIdAndSemestreId(Long parcoursId, Long semestreId);
}
