package edu.ipsas.edt.model;

import jakarta.persistence.*;
import java.util.HashSet;
import java.util.Set;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter
@Setter
public class Enseignant {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nom;
    private String prenom;
    private String cin;
    private String adresse;
    private String telephoneMobile;
    private String email;
    private String specialite;
    @ManyToOne(fetch = FetchType.LAZY)
    private Grade grade;
    @ManyToOne(fetch = FetchType.LAZY)
    private Statut statut;
    @ManyToMany
    @JoinTable(name = "enseignant_departement",
            joinColumns = @JoinColumn(name = "enseignant_id"),
            inverseJoinColumns = @JoinColumn(name = "departement_id"))
    private Set<Departement> departements = new HashSet<>();
}
