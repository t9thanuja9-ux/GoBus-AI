package com.gobusai.apigateway;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClientResponseException;

import java.net.URI;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@RestController
public class GatewayProxyController {

    private static final Set<String> HOP_BY_HOP_HEADERS = Set.of(
            "host",
            "connection",
            "keep-alive",
            "proxy-authenticate",
            "proxy-authorization",
            "te",
            "trailers",
            "transfer-encoding",
            "upgrade",
            "content-length",
            "access-control-allow-origin",
            "access-control-allow-credentials",
            "access-control-allow-methods",
            "access-control-allow-headers",
            "access-control-expose-headers",
            "access-control-max-age"
    );

    private final RestClient restClient;
    private final String routeServiceUrl;

    public GatewayProxyController(
            RestClient gatewayRestClient,
            @Value("${gobus.services.route-service-url:http://localhost:8082}") String routeServiceUrl
    ) {
        this.restClient = gatewayRestClient;
        this.routeServiceUrl = routeServiceUrl.endsWith("/")
                ? routeServiceUrl.substring(0, routeServiceUrl.length() - 1)
                : routeServiceUrl;
    }

    @RequestMapping("/api/routes/**")
    public ResponseEntity<byte[]> proxyRoutes(
            HttpServletRequest request,
            @RequestBody(required = false) byte[] body
    ) {
        return forwardRequest(request, body, routeServiceUrl);
    }

    private ResponseEntity<byte[]> forwardRequest(
            HttpServletRequest request,
            byte[] body,
            String targetBaseUrl
    ) {
        String path = request.getRequestURI();
        String query = request.getQueryString();
        String targetUrl = targetBaseUrl + path + (StringUtils.hasText(query) ? "?" + query : "");

        HttpMethod method = HttpMethod.valueOf(request.getMethod());
        HttpHeaders outgoingHeaders = copyRequestHeaders(request);

        try {
            RestClient.RequestBodySpec spec = restClient.method(method)
                    .uri(URI.create(targetUrl))
                    .headers(h -> h.addAll(outgoingHeaders));

            if (body != null && body.length > 0 && hasRequestBody(method)) {
                spec = spec.body(body);
            }

            ResponseEntity<byte[]> upstreamResponse = spec.retrieve().toEntity(byte[].class);
            return buildResponse(upstreamResponse);
        } catch (ResourceAccessException ex) {
            throw ex;
        } catch (RestClientResponseException ex) {
            HttpHeaders responseHeaders = filterResponseHeaders(ex.getResponseHeaders());
            return ResponseEntity
                    .status(ex.getStatusCode())
                    .headers(responseHeaders)
                    .body(ex.getResponseBodyAsByteArray());
        }
    }

    private boolean hasRequestBody(HttpMethod method) {
        return method == HttpMethod.POST
                || method == HttpMethod.PUT
                || method == HttpMethod.PATCH
                || method == HttpMethod.DELETE;
    }

    private HttpHeaders copyRequestHeaders(HttpServletRequest request) {
        HttpHeaders headers = new HttpHeaders();
        var headerNames = request.getHeaderNames();
        while (headerNames != null && headerNames.hasMoreElements()) {
            String name = headerNames.nextElement();
            if (!HOP_BY_HOP_HEADERS.contains(name.toLowerCase(Locale.ROOT))) {
                List<String> values = Collections.list(request.getHeaders(name));
                headers.put(name, values);
            }
        }
        return headers;
    }

    private HttpHeaders filterResponseHeaders(HttpHeaders upstreamHeaders) {
        HttpHeaders headers = new HttpHeaders();
        if (upstreamHeaders != null) {
            upstreamHeaders.forEach((name, values) -> {
                if (!HOP_BY_HOP_HEADERS.contains(name.toLowerCase(Locale.ROOT))) {
                    headers.put(name, values);
                }
            });
        }
        return headers;
    }

    private ResponseEntity<byte[]> buildResponse(ResponseEntity<byte[]> upstreamResponse) {
        HttpHeaders headers = filterResponseHeaders(upstreamResponse.getHeaders());
        MediaType contentType = upstreamResponse.getHeaders().getContentType();
        if (contentType != null) {
            headers.setContentType(contentType);
        }
        return ResponseEntity
                .status(upstreamResponse.getStatusCode())
                .headers(headers)
                .body(upstreamResponse.getBody());
    }
}
