package edu.ipsas.edt.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter
@Setter
public class Utilisateur {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nom;
    private String prenom;
    private String cin;
    private String adresse;
    private String telephoneMobile;
    private String telephoneFixe;
    private String email;
    private String fonction;
    private String login;
    private String motDePasse;
    @Enumerated(EnumType.STRING)
    private Role role;
    private boolean actif;
    @ManyToOne(fetch = FetchType.LAZY)
    private Departement departement;
}
