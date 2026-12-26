package edu.ipsas.edt.repository;

import edu.ipsas.edt.model.Semestre;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SemestreRepository extends JpaRepository<Semestre, Long> {
}
