package edu.ipsas.edt.repository;

import edu.ipsas.edt.model.Jour;
import edu.ipsas.edt.model.Seance;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface SeanceRepository extends JpaRepository<Seance, Long> {
    List<Seance> findByEmploiId(Long emploiId);

    Optional<Seance> findByEmploiIdAndJourAndCreneauId(Long emploiId, Jour jour, Long creneauId);

    /** Séances d'autres emplois du temps, au même moment et sur une période commune. */
    @Query("""
            select s from Seance s join fetch s.emploi e join fetch e.groupe
            where s.jour = :jour and s.creneau.id = :creneauId and e.id <> :emploiId
              and e.dateDebut <= :fin and e.dateFin >= :debut
              and (s.enseignant is not null or s.salle is not null)""")
    List<Seance> findSimultanees(Jour jour, Long creneauId, Long emploiId, LocalDate debut, LocalDate fin);

    @Query("select distinct s.matiere.id from Seance s where s.enseignant.id = :enseignantId")
    Set<Long> findMatieresEnseignees(Long enseignantId);
}
