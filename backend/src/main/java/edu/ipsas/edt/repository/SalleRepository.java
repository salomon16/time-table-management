package edu.ipsas.edt.repository;

import edu.ipsas.edt.model.Salle;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SalleRepository extends JpaRepository<Salle, Long> {
    List<Salle> findDistinctByDepartementsIdAndDisponibleTrueOrderByNumero(Long departementId);
}
