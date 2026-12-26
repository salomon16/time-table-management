package edu.ipsas.edt.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter
@Setter
public class Seance {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    private Emploi emploi;
    @Enumerated(EnumType.STRING)
    private Jour jour;
    @ManyToOne(fetch = FetchType.LAZY)
    private Creneau creneau;
    @ManyToOne(fetch = FetchType.LAZY)
    private Matiere matiere;
    @ManyToOne(fetch = FetchType.LAZY)
    private Enseignant enseignant;
    @ManyToOne(fetch = FetchType.LAZY)
    private Salle salle;
}
