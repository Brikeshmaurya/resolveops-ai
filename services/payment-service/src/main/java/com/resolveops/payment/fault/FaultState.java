package com.resolveops.payment.fault;

import org.springframework.stereotype.Component;

@Component
public class FaultState {
    public enum Type { NONE, DOWN, SLOW }

    private volatile Type current = Type.NONE;

    public Type get() { return current; }
    public void set(Type type) { current = type; }
}
