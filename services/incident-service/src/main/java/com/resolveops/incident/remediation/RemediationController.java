package com.resolveops.incident.remediation;

import com.resolveops.incident.incident.Incident;
import com.resolveops.incident.incident.IncidentService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;

@RestController
@RequestMapping("/incidents")
public class RemediationController {
    public record Diagnosis(String diagnosis, String suggestedFix) {}

    private final IncidentService incidents;
    private final RestClient client;
    private final String faultsUrl;
    private final String orderUrl;

    public RemediationController(IncidentService incidents,
                                 @Value("${remediation.payment-faults-url}") String faultsUrl,
                                 @Value("${monitor.order-url}") String orderUrl) {
        this.incidents = incidents;
        this.faultsUrl = faultsUrl;
        this.orderUrl = orderUrl;

        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(2));
        factory.setReadTimeout(Duration.ofSeconds(5));
        this.client = RestClient.builder().requestFactory(factory).build();
    }

    @PostMapping("/diagnosis")
    public String diagnosis(@RequestBody Diagnosis body) {
        int count = incidents.diagnose(body.diagnosis(), body.suggestedFix());
        return "Diagnosis saved on " + count + " incidents";
    }

    @PostMapping("/{id}/approve")
    public String approve(@PathVariable("id") String id) {
        Incident incident = openWithDiagnosis(id);

        if (!"reset_fault".equals(incident.getSuggestedFix())) {
            incidents.escalate(incident);
            return "Escalated to engineer";
        }
        if (fixAndVerify()) {
            incidents.resolve("payment-service");
            incidents.resolve("order-service");
            return "Fix applied and verified";
        }
        incidents.escalate(incident);
        return "Fix failed, escalated to engineer";
    }

    @PostMapping("/{id}/reject")
    public String reject(@PathVariable("id") String id) {
        incidents.escalate(openWithDiagnosis(id));
        return "Rejected, escalated to engineer";
    }

    private Incident openWithDiagnosis(String id) {
        Incident incident = incidents.find(id);
        if (incident == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        if (!incident.getStatus().equals("OPEN") || incident.getSuggestedFix() == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Not open or not diagnosed");
        }
        return incident;
    }

    private boolean fixAndVerify() {
        try {
            client.delete().uri(faultsUrl).retrieve().toBodilessEntity();
            for (int i = 0; i < 3; i++) {
                client.post().uri(orderUrl).retrieve().toBodilessEntity();
            }
            return true;
        } catch (RestClientException e) {
            return false;
        }
    }
}
