package com.resolveops.payment.fault;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/faults")
public class FaultController {
    private final FaultState state;

    public FaultController(FaultState state) { this.state = state; }

    @PostMapping("/{type}")
    public String inject(@PathVariable("type") FaultState.Type type) {
        state.set(type);
        return "Fault set: " + type;
    }

    @DeleteMapping
    public String reset() {
        state.set(FaultState.Type.NONE);
        return "Fault reset";
    }
}
