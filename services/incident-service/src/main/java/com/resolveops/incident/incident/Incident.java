package com.resolveops.incident.incident;

import java.time.Instant;

public record Incident(String id, String service, String severity, String reason,
                       String status, Instant openedAt, Instant resolvedAt) {

    public Incident resolve() {
        return new Incident(id, service, severity, reason, "RESOLVED", openedAt, Instant.now());
    }
}
