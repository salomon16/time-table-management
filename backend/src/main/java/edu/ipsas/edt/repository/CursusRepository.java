package edu.ipsas.edt.repository;

import edu.ipsas.edt.model.Cursus;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CursusRepository extends JpaRepository<Cursus, Long> {
}
