package edu.ipsas.edt.web;

import java.util.List;
import lombok.Getter;
import org.springframework.http.HttpStatus;

/** Erreur métier dont le message est destiné à l'utilisateur. */
@Getter
public class ApiException extends RuntimeException {
    private final HttpStatus statut;
    private final List<String> details;

    private ApiException(HttpStatus statut, String message, List<String> details) {
        super(message);
        this.statut = statut;
        this.details = details;
    }

    public static ApiException invalide(String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, message, List.of());
    }

    public static ApiException introuvable() {
        return new ApiException(HttpStatus.NOT_FOUND, "Cet élément n'existe pas ou plus.", List.of());
    }

    public static ApiException serviceExterne(String message, Throwable cause) {
        ApiException e = new ApiException(HttpStatus.BAD_GATEWAY, message, List.of());
        e.initCause(cause);
        return e;
    }

    public static ApiException conflit(List<String> conflits) {
        return new ApiException(HttpStatus.CONFLICT, String.join(" ", conflits), conflits);
    }
}
