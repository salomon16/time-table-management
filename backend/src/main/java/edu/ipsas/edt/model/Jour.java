package edu.ipsas.edt.model;

public enum Jour {
    LUNDI, MARDI, MERCREDI, JEUDI, VENDREDI, SAMEDI, DIMANCHE;

    public String libelle() {
        return name().charAt(0) + name().substring(1).toLowerCase();
    }
}
