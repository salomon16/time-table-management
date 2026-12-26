package edu.ipsas.edt.repository;

import edu.ipsas.edt.model.VerrouPlanning;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

public interface VerrouPlanningRepository extends Repository<VerrouPlanning, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select v from VerrouPlanning v where v.id = 1")
    VerrouPlanning verrouiller();
}
