package com.gobusai.apigateway;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Configuration
@RestControllerAdvice
public class GatewayExceptionHandler implements WebMvcConfigurer {

    private final List<String> allowedOrigins;

    public GatewayExceptionHandler(
            @Value("${gobus.gateway.allowed-origins:http://localhost:3000,http://localhost:5173,http://localhost:5500,http://localhost:8080,http://127.0.0.1:3000,http://127.0.0.1:5173,http://127.0.0.1:5500,http://127.0.0.1:8080}") List<String> allowedOrigins
    ) {
        this.allowedOrigins = allowedOrigins;
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins(allowedOrigins.toArray(String[]::new))
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(true)
                .maxAge(3600);
    }

    @ExceptionHandler(ResourceAccessException.class)
    public ResponseEntity<?> handleUpstreamUnavailable(
            ResourceAccessException ex,
            HttpServletRequest request
    ) {
        Map<String, Object> errorBody = new LinkedHashMap<>();
        errorBody.put("timestamp", Instant.now().toString());
        errorBody.put("status", HttpStatus.SERVICE_UNAVAILABLE.value());
        errorBody.put("error", "Service Unavailable");
        errorBody.put("message", "Target microservice is currently unreachable or timed out.");
        errorBody.put("path", request.getRequestURI());

        return ResponseEntity
                .status(HttpStatus.SERVICE_UNAVAILABLE)
                .contentType(MediaType.APPLICATION_JSON)
                .body(errorBody);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<?> handleGeneralError(
            Exception ex,
            HttpServletRequest request
    ) {
        Map<String, Object> errorBody = new LinkedHashMap<>();
        errorBody.put("timestamp", Instant.now().toString());
        errorBody.put("status", HttpStatus.BAD_GATEWAY.value());
        errorBody.put("error", "Bad Gateway");
        errorBody.put("message", ex.getMessage() != null ? ex.getMessage() : "Gateway error occurred.");
        errorBody.put("path", request.getRequestURI());

        return ResponseEntity
                .status(HttpStatus.BAD_GATEWAY)
                .contentType(MediaType.APPLICATION_JSON)
                .body(errorBody);
    }
}