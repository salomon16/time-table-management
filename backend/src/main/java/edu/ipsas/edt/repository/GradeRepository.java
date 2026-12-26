package edu.ipsas.edt.repository;

import edu.ipsas.edt.model.Grade;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GradeRepository extends JpaRepository<Grade, Long> {
}
