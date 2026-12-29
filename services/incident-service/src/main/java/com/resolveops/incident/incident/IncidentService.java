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
        if (repository.existsByServiceAndStatusNot(service, "RESOLVED")) return;

        var incident = repository.save(new Incident(service, severity, reason));
        log.error("Incident opened: {} {} {}", incident.getId(), service, reason);
    }

    public synchronized void resolve(String service) {
        for (var incident : repository.findByServiceAndStatusNot(service, "RESOLVED")) {
            incident.resolve();
            repository.save(incident);
            log.info("Incident resolved: {}", incident.getId());
        }
    }

    public synchronized int diagnose(String diagnosis, String suggestedFix) {
        var open = repository.findByStatus("OPEN");
        open.forEach(i -> i.diagnose(diagnosis, suggestedFix));
        repository.saveAll(open);
        return open.size();
    }

    public synchronized void escalate(Incident incident) {
        incident.escalate();
        repository.save(incident);
        log.warn("Incident escalated: {}", incident.getId());
    }

    public Incident find(String id) {
        return all().stream().filter(i -> i.getId().equals(id)).findFirst().orElse(null);
    }

    public List<Incident> all() {
        return repository.findAll(Sort.by("id"));
    }
}
