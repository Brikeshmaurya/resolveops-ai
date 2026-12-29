package com.resolveops.incident.incident;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface IncidentRepository extends JpaRepository<Incident, Long> {
    boolean existsByServiceAndStatus(String service, String status);
    List<Incident> findByServiceAndStatus(String service, String status);
}
