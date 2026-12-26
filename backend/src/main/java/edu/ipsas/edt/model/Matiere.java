package edu.ipsas.edt.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter
@Setter
public class Matiere {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nom;
    private String type;
    private String description;
    private BigDecimal nombreHeure;
    private BigDecimal volumeCours;
    private BigDecimal volumeTd;
    private BigDecimal volumeTp;
    private BigDecimal credit;
    private Integer coefficient;
    @ManyToOne(fetch = FetchType.LAZY)
    private Unite unite;
}
