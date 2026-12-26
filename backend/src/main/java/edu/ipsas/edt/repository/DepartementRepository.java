package edu.ipsas.edt.repository;

import edu.ipsas.edt.model.Departement;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DepartementRepository extends JpaRepository<Departement, Long> {
}
