package com.resolveops.incident.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/auth")
public class AuthController {
    public record Login(String username, String password) {}

    private final JwtEncoder encoder;
    private final String username;
    private final String password;

    public AuthController(JwtEncoder encoder,
                          @Value("${ADMIN_USERNAME}") String username,
                          @Value("${ADMIN_PASSWORD}") String password) {
        this.encoder = encoder;
        this.username = username;
        this.password = password;
    }

    @PostMapping("/login")
    public Map<String, String> login(@RequestBody Login body) {
        if (!username.equals(body.username()) || !matches(password, body.password())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        var claims = JwtClaimsSet.builder()
                .subject(username)
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(3600))
                .build();
        var header = JwsHeader.with(MacAlgorithm.HS256).build();
        return Map.of("token", encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue());
    }

    private boolean matches(String expected, String given) {
        return given != null && MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8), given.getBytes(StandardCharsets.UTF_8));
    }
}