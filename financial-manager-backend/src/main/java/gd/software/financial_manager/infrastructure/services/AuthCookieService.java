package gd.software.financial_manager.infrastructure.services;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;

@Service
public class AuthCookieService {

    public static final String ACCESS_COOKIE = "fm_access_token";
    public static final String REFRESH_COOKIE = "fm_refresh_token";

    private static final long REFRESH_TOKEN_MAX_AGE_SECONDS = 7L * 24 * 60 * 60;

    private final boolean secure;
    private final String path;
    private final long accessTokenMaxAgeSeconds;

    public AuthCookieService(@Value("${app.cookie-secure:false}") boolean secure,
                             @Value("${server.servlet.context-path:/api}") String contextPath,
                             @Value("${jwt.expiration-ms:900000}") long jwtExpirationMs) {
        this.secure = secure;
        this.path = contextPath;
        this.accessTokenMaxAgeSeconds = Math.max(1, jwtExpirationMs / 1000);
    }

    public ResponseCookie accessTokenCookie(String token) {
        return ResponseCookie.from(ACCESS_COOKIE, token)
                .httpOnly(true)
                .secure(secure)
                .sameSite("Lax")
                .path(path)
                .maxAge(accessTokenMaxAgeSeconds)
                .build();
    }

    public ResponseCookie refreshTokenCookie(String token) {
        return ResponseCookie.from(REFRESH_COOKIE, token)
                .httpOnly(true)
                .secure(secure)
                .sameSite("Lax")
                .path(path)
                .maxAge(REFRESH_TOKEN_MAX_AGE_SECONDS)
                .build();
    }

    public ResponseCookie expiredAccessTokenCookie() {
        return ResponseCookie.from(ACCESS_COOKIE, "")
                .httpOnly(true).secure(secure).sameSite("Lax").path(path).maxAge(0).build();
    }

    public ResponseCookie expiredRefreshTokenCookie() {
        return ResponseCookie.from(REFRESH_COOKIE, "")
                .httpOnly(true).secure(secure).sameSite("Lax").path(path).maxAge(0).build();
    }
}
