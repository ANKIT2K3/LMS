package com.lms.auth;


import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;



import javax.crypto.SecretKey;

import java.nio.charset.StandardCharsets;
import java.util.Date;

@Service
public class JwtService {

    @Value("${app.jwt.secret}")
    private String secret;

    @Value("${app.jwt.expiration-ms}")
    private long expiration;

    // private SecretKey getSigningKey() {
    //     return Keys.hmacShaKeyFor(Decoders.BASE64.decode(secret));
    // }

    private SecretKey getSigningKey() {
    byte[] keyBytes = secret.getBytes(StandardCharsets.UTF_8);
    System.out.println("JWT secret length in bytes: " + keyBytes.length);
    return Keys.hmacShaKeyFor(keyBytes);
}


    public String generateToken(UserDetails user, Role activeRole) {
    return Jwts.builder()
            .subject(user.getUsername())
            .claim("role", activeRole.name())      // e.g. "TRAINER"
            .issuedAt(new Date())
            .expiration(new Date(System.currentTimeMillis() + expiration))
            .signWith(getSigningKey())
            .compact();
}

    public String extractUsername(String token) {
        return extractAllClaims(token).getSubject();
    }

    public boolean isTokenValid(String token, UserDetails user) {
        Claims claims = extractAllClaims(token); // throws if signature is bad or token expired
        return claims.getSubject().equals(user.getUsername())
                && claims.getExpiration().after(new Date());
    }

    private Claims extractAllClaims(String token) {
        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public String extractRole(String token) {
    return extractAllClaims(token).get("role", String.class);
}
}