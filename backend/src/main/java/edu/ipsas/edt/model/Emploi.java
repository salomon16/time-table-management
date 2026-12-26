package edu.ipsas.edt.model;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter
@Setter
public class Emploi {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    private AnneeAcademique annee;
    @ManyToOne(fetch = FetchType.LAZY)
    private Semestre semestre;
    @ManyToOne(fetch = FetchType.LAZY)
    private Groupe groupe;
    private LocalDate dateDebut;
    private LocalDate dateFin;
    @ElementCollection
    @CollectionTable(name = "emploi_jour", joinColumns = @JoinColumn(name = "emploi_id"))
    @Column(name = "jour")
    @Enumerated(EnumType.STRING)
    private Set<Jour> jours = new HashSet<>();
}
