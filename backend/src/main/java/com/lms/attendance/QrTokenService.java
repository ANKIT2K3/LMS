package com.lms.attendance;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.MultiFormatWriter;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.Arrays;
import java.util.Base64;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Short-lived HMAC-signed attendance tokens, carried inside a QR code.
 *
 * Token format: v1.<sessionId>.<expiryEpochMilli>.<nonce>.<signature>
 * The signature covers everything before it, so a token cannot be forged
 * or have its session / expiry altered. Tokens are only valid for a few
 * seconds, which makes replaying or reusing a photographed QR useless.
 *
 * Ported from the Scanner_Attendance prototype and adapted to the LMS
 * sessions table (numeric session ids).
 */
@Service
public class QrTokenService {

    public static final int VALID_SECONDS = 30;

    private final byte[] secret;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public QrTokenService(@Value("${app.attendance.qr-secret}") String secret, Clock clock) {
        this.secret = secret.getBytes(StandardCharsets.UTF_8);
        this.clock = clock;
        if (this.secret.length < 32) {
            throw new IllegalArgumentException("app.attendance.qr-secret must contain at least 32 bytes.");
        }
    }

    public record IssuedToken(String token, Instant expiresAt, Instant serverTime) {}

    public record VerifiedToken(Long sessionId, Instant expiresAt) {}

    public IssuedToken issue(Long sessionId) {
        Instant now = clock.instant();
        Instant expiry = now.plusSeconds(VALID_SECONDS);
        byte[] nonce = new byte[12];
        random.nextBytes(nonce);
        String body = "v1." + sessionId + "." + expiry.toEpochMilli() + "."
                + Base64.getUrlEncoder().withoutPadding().encodeToString(nonce);
        return new IssuedToken(body + "." + Base64.getUrlEncoder().withoutPadding().encodeToString(sign(body)),
                expiry, now);
    }

    public VerifiedToken verify(String token) {
        if (token == null || token.length() > 1024) throw invalid();
        String[] parts = token.split("\\.", -1);
        if (parts.length != 5 || !parts[0].equals("v1")
                || !parts[3].matches("[A-Za-z0-9_-]{16}")
                || !parts[4].matches("[A-Za-z0-9_-]{43}")) throw invalid();
        try {
            String body = String.join(".", Arrays.copyOf(parts, 4));
            if (!MessageDigest.isEqual(sign(body), Base64.getUrlDecoder().decode(parts[4]))) throw invalid();
            if (!parts[1].matches("\\d{1,19}")) throw invalid();
            Long sessionId = Long.parseLong(parts[1]);
            Instant expiry = Instant.ofEpochMilli(Long.parseLong(parts[2]));
            if (!clock.instant().isBefore(expiry)) {
                throw new IllegalArgumentException(
                        "This QR code has expired. Ask your trainer for the latest code.");
            }
            return new VerifiedToken(sessionId, expiry);
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (RuntimeException e) {
            throw invalid();
        }
    }

    /** Renders a token as a QR code PNG data URL, ready to display in an <img>. */
    public String imageDataUrl(String token) {
        try {
            BitMatrix matrix = new MultiFormatWriter().encode(token, BarcodeFormat.QR_CODE, 480, 480,
                    Map.of(EncodeHintType.MARGIN, 4, EncodeHintType.ERROR_CORRECTION, ErrorCorrectionLevel.M));
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            MatrixToImageWriter.writeToStream(matrix, "PNG", output);
            return "data:image/png;base64," + Base64.getEncoder().encodeToString(output.toByteArray());
        } catch (Exception e) {
            throw new IllegalStateException("Could not generate QR code", e);
        }
    }

    private byte[] sign(String body) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            return mac.doFinal(body.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("HMAC-SHA256 unavailable", e);
        }
    }

    private IllegalArgumentException invalid() {
        return new IllegalArgumentException("This is not a valid LMS attendance QR code.");
    }
}
