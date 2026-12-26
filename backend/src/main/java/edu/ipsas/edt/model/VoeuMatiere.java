package edu.ipsas.edt.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter
@Setter
public class VoeuMatiere {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    private Enseignant enseignant;
    @ManyToOne(fetch = FetchType.LAZY)
    private Matiere matiere;
}
