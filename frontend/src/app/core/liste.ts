import { httpResource } from '@angular/common/http';
import { computed } from '@angular/core';

/**
 * Lecture réactive d'une adresse de l'API, avec une valeur par défaut pendant le chargement et en
 * cas d'échec (httpResource.value() lève sinon une exception dans le gabarit).
 */
export function lectureApi<T>(adresse: () => string, defaut: NoInfer<T>) {
  const ressource = httpResource<T>(adresse);
  return {
    value: computed(() => (ressource.hasValue() ? (ressource.value() as T) : defaut)),
    isLoading: ressource.isLoading,
    reload: () => ressource.reload(),
    set: (valeur: T) => ressource.set(valeur),
  };
}
