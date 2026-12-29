package com.resolveops.incident.incident;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface IncidentRepository extends JpaRepository<Incident, Long> {
    boolean existsByServiceAndStatusNot(String service, String status);
    List<Incident> findByServiceAndStatusNot(String service, String status);
    List<Incident> findByStatus(String status);
}
