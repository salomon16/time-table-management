package edu.ipsas.edt.web;

import jakarta.validation.Valid;
import java.util.Collection;
import java.util.List;
import java.util.Set;
import java.util.function.Function;
import java.util.function.Supplier;
import java.util.stream.Collectors;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/** Opérations communes aux données de référence : lister, lire, créer, modifier, supprimer. */
@Transactional
public abstract class CrudController<E, D> {
    protected final JpaRepository<E, Long> repository;
    private final References references;
    private final Supplier<E> constructeur;
    private final Sort tri;

    protected CrudController(JpaRepository<E, Long> repository, References references, Supplier<E> constructeur, Sort tri) {
        this.repository = repository;
        this.references = references;
        this.constructeur = constructeur;
        this.tri = tri;
    }

    protected abstract D toDto(E entite);

    protected abstract void apply(D dto, E entite);

    @GetMapping
    @Transactional(readOnly = true)
    public List<D> lister() {
        return repository.findAll(tri).stream().map(this::toDto).toList();
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public D lire(@PathVariable Long id) {
        return toDto(trouver(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public D creer(@Valid @RequestBody D dto) {
        E entite = constructeur.get();
        apply(dto, entite);
        return toDto(repository.save(entite));
    }

    @PutMapping("/{id}")
    public D modifier(@PathVariable Long id, @Valid @RequestBody D dto) {
        E entite = trouver(id);
        apply(dto, entite);
        return toDto(entite);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(@PathVariable Long id) {
        repository.delete(trouver(id));
    }

    protected E trouver(Long id) {
        return repository.findById(id).orElseThrow(ApiException::introuvable);
    }

    protected <T> T ref(Class<T> type, Long id) {
        return references.ref(type, id);
    }

    protected <T> Set<T> refs(Class<T> type, Collection<Long> ids) {
        return references.refs(type, ids);
    }

    /** Lit une propriété d'une association facultative. */
    protected static <T, R> R val(T entite, Function<T, R> propriete) {
        return entite == null ? null : propriete.apply(entite);
    }

    protected static <T> Set<Long> ids(Collection<T> entites, Function<T, Long> id) {
        return entites.stream().map(id).collect(Collectors.toSet());
    }

    protected static <T> List<String> noms(Collection<T> entites, Function<T, String> nom) {
        return entites.stream().map(nom).sorted().toList();
    }
}
