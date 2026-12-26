package edu.ipsas.edt.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;

/** Ligne unique servant à sérialiser les modifications des emplois du temps. */
@Entity
public class VerrouPlanning {
    @Id
    private Long id;
}
