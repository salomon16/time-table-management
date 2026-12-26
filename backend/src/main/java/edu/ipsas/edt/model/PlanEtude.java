package edu.ipsas.edt.model;

import jakarta.persistence.*;
import java.util.HashSet;
import java.util.Set;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter
@Setter
public class PlanEtude {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    private Semestre semestre;
    @ManyToOne(fetch = FetchType.LAZY)
    private Parcours parcours;
    @ManyToMany
    @JoinTable(name = "plan_etude_matiere",
            joinColumns = @JoinColumn(name = "plan_etude_id"),
            inverseJoinColumns = @JoinColumn(name = "matiere_id"))
    private Set<Matiere> matieres = new HashSet<>();
}
