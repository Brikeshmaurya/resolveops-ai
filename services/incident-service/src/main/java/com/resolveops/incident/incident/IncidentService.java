package com.resolveops.incident.incident;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Service
public class IncidentService {
    private static final Logger log = LoggerFactory.getLogger(IncidentService.class);
    private final List<Incident> incidents = new ArrayList<>();
    private int nextId = 101;

    public synchronized void open(String service, String severity, String reason) {
        boolean alreadyOpen = incidents.stream()
                .anyMatch(i -> i.service().equals(service) && i.status().equals("OPEN"));
        if (alreadyOpen) return;

        var incident = new Incident("INC-" + nextId++, service, severity, reason,
                "OPEN", Instant.now(), null);
        incidents.add(incident);
        log.error("Incident opened: {} {} {}", incident.id(), service, reason);
    }

    public synchronized void resolve(String service) {
        incidents.replaceAll(i -> {
            if (!i.service().equals(service) || !i.status().equals("OPEN")) return i;
            log.info("Incident resolved: {}", i.id());
            return i.resolve();
        });
    }

    public synchronized List<Incident> all() {
        return List.copyOf(incidents);
    }
}
