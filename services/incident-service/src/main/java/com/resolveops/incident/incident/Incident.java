package com.resolveops.incident.incident;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "incidents")
public class Incident {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String service;
    private String severity;
    @Column(columnDefinition = "text")
    private String reason;
    private String status;
    private Instant openedAt;
    private Instant resolvedAt;
    @Column(columnDefinition = "text")
    private String diagnosis;
    private String suggestedFix;

    protected Incident() {}

    public Incident(String service, String severity, String reason) {
        this.service = service;
        this.severity = severity;
        this.reason = reason;
        this.status = "OPEN";
        this.openedAt = Instant.now();
    }

    public void diagnose(String diagnosis, String suggestedFix) {
        this.diagnosis = diagnosis;
        this.suggestedFix = suggestedFix;
    }

    public void escalate() { this.status = "ESCALATED"; }

    public void resolve() {
        this.status = "RESOLVED";
        this.resolvedAt = Instant.now();
    }

    public String getId() { return "INC-" + (100 + id); }
    public String getService() { return service; }
    public String getSeverity() { return severity; }
    public String getReason() { return reason; }
    public String getStatus() { return status; }
    public Instant getOpenedAt() { return openedAt; }
    public Instant getResolvedAt() { return resolvedAt; }
    public String getDiagnosis() { return diagnosis; }
    public String getSuggestedFix() { return suggestedFix; }
}
