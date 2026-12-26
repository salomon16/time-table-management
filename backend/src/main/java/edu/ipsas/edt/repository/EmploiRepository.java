package edu.ipsas.edt.repository;

import edu.ipsas.edt.model.Emploi;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface EmploiRepository extends JpaRepository<Emploi, Long> {
    List<Emploi> findAllByOrderByDateDebutDescGroupeNomAsc();

    /** Emplois du même groupe dont la période chevauche celle donnée. */
    @Query("""
            select count(e) > 0 from Emploi e
            where e.groupe.id = :groupeId and e.id <> :exclu
              and e.dateDebut <= :fin and e.dateFin >= :debut""")
    boolean existeChevauchement(Long groupeId, LocalDate debut, LocalDate fin, Long exclu);
}
