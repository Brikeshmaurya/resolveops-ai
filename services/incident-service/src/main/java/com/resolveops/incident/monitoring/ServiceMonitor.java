package com.resolveops.incident.monitoring;

import com.resolveops.incident.incident.IncidentService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

@Component
public class ServiceMonitor {
    private static final int LIMIT = 3;

    private final IncidentService incidents;
    private final RestClient client;
    private final Map<String, String> targets;
    private final Map<String, Integer> failures = new HashMap<>();
    private final Map<String, Integer> successes = new HashMap<>();

    public ServiceMonitor(IncidentService incidents,
                          @Value("${monitor.order-url}") String orderUrl,
                          @Value("${monitor.payment-url}") String paymentUrl) {
        this.incidents = incidents;
        this.targets = Map.of("order-service", orderUrl, "payment-service", paymentUrl);

        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(2));
        factory.setReadTimeout(Duration.ofSeconds(5));
        this.client = RestClient.builder().requestFactory(factory).build();
    }

    @Scheduled(fixedDelayString = "${monitor.interval-ms}")
    public void check() {
        targets.forEach(this::probe);
    }

    private void probe(String service, String url) {
        try {
            client.post().uri(url).retrieve().toBodilessEntity();
            failures.put(service, 0);
            if (successes.merge(service, 1, Integer::sum) >= LIMIT) {
                incidents.resolve(service);
            }
        } catch (ResourceAccessException e) {
            fail(service, "MEDIUM", "No response (timeout or unreachable)");
        } catch (RestClientException e) {
            fail(service, "HIGH", "Error response: " + e.getMessage());
        }
    }

    private void fail(String service, String severity, String reason) {
        successes.put(service, 0);
        if (failures.merge(service, 1, Integer::sum) >= LIMIT) {
            incidents.open(service, severity, reason);
        }
    }
}
