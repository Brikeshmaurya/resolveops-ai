package com.resolveops.incident.incident;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class IncidentService {
    private static final Logger log = LoggerFactory.getLogger(IncidentService.class);
    private final IncidentRepository repository;

    public IncidentService(IncidentRepository repository) { this.repository = repository; }

    public synchronized void open(String service, String severity, String reason) {
        if (repository.existsByServiceAndStatus(service, "OPEN")) return;

        var incident = repository.save(new Incident(service, severity, reason));
        log.error("Incident opened: {} {} {}", incident.getId(), service, reason);
    }

    public synchronized void resolve(String service) {
        for (var incident : repository.findByServiceAndStatus(service, "OPEN")) {
            incident.resolve();
            repository.save(incident);
            log.info("Incident resolved: {}", incident.getId());
        }
    }

    public List<Incident> all() {
        return repository.findAll(Sort.by("id"));
    }
}
