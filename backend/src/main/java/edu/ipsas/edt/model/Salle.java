package edu.ipsas.edt.model;

import jakarta.persistence.*;
import java.util.HashSet;
import java.util.Set;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter
@Setter
public class Salle {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String numero;
    private Integer capacite;
    private boolean disponible;
    @ManyToOne(fetch = FetchType.LAZY)
    private TypeSalle typeSalle;
    @ManyToMany
    @JoinTable(name = "salle_departement",
            joinColumns = @JoinColumn(name = "salle_id"),
            inverseJoinColumns = @JoinColumn(name = "departement_id"))
    private Set<Departement> departements = new HashSet<>();
}
