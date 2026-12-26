package edu.ipsas.edt.web;

import java.sql.SQLException;
import java.util.stream.Collectors;
import org.springframework.core.NestedExceptionUtils;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {

    @ExceptionHandler
    ProblemDetail erreurMetier(ApiException e) {
        ProblemDetail probleme = ProblemDetail.forStatusAndDetail(e.getStatut(), e.getMessage());
        probleme.setProperty("details", e.getDetails());
        return probleme;
    }

    @ExceptionHandler
    ProblemDetail integrite(DataIntegrityViolationException e) {
        String etat = NestedExceptionUtils.getMostSpecificCause(e) instanceof SQLException sql ? sql.getSQLState() : "";
        String message = switch (etat) {
            case "23505" -> "Un élément identique existe déjà.";
            case "23503" -> "Cet élément est utilisé ailleurs : il ne peut pas être supprimé.";
            default -> "Les données sont incompatibles avec celles déjà enregistrées.";
        };
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, message);
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException e, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        String message = e.getBindingResult().getFieldErrors().stream()
                .map(f -> f.getField() + " : " + f.getDefaultMessage())
                .sorted()
                .collect(Collectors.joining(" ; "));
        return handleExceptionInternal(e, ProblemDetail.forStatusAndDetail(status, message), headers, status, request);
    }
}
