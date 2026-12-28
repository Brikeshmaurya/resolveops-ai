package com.resolveops.order.service;

import com.resolveops.order.client.PaymentClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

@Service
public class OrderService {
    private static final Logger log = LoggerFactory.getLogger(OrderService.class);
    private final PaymentClient payments;

    public OrderService(PaymentClient payments) { this.payments = payments; }

    public String create() {
        String orderId = UUID.randomUUID().toString();
        try {
            String paymentId = payments.pay();
            log.info("Order {} placed, payment {}", orderId, paymentId);
            return orderId;
        } catch (RestClientException e) {
            log.error("Order {} failed: payment call error: {}", orderId, e.getMessage());
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Payment unavailable");
        }
    }
}
