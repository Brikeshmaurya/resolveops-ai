package com.resolveops.payment.service;

import com.resolveops.payment.fault.FaultState;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

@Service
public class PaymentService {
    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);
    private final FaultState faults;

    public PaymentService(FaultState faults) { this.faults = faults; }

    public String pay() {
        FaultState.Type fault = faults.get();

        if (fault == FaultState.Type.DOWN) {
            log.error("Payment failed: service unavailable");
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
        }
        if (fault == FaultState.Type.SLOW) {
            log.warn("Payment processing is slow: delaying 8s");
            try {
                Thread.sleep(8000);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }

        String id = UUID.randomUUID().toString();
        log.info("Payment successful: {}", id);
        return id;
    }
}
