package edu.ipsas.edt.web;

import edu.ipsas.edt.service.ImportEnseignantsService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Imports depuis des API publiques, réservés aux administrateurs (voir SecurityConfig). */
@RestController
@RequestMapping("/api/imports")
@RequiredArgsConstructor
public class ImportController {
    private final ImportEnseignantsService enseignants;

    public record Demande(@Min(1) @Max(100) int nombre, @NotNull Long departementId) {
    }

    @PostMapping("/enseignants")
    public ImportEnseignantsService.Resultat importerEnseignants(@Valid @RequestBody Demande demande) {
        return enseignants.importer(demande.nombre(), demande.departementId());
    }
}
