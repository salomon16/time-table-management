package edu.ipsas.edt.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter
@Setter
public class Niveau {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nom;
    private String abbreviation;
    @ManyToOne(fetch = FetchType.LAZY)
    private Parcours parcours;
}
