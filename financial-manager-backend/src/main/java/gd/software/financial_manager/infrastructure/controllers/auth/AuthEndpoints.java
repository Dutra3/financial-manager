package gd.software.financial_manager.infrastructure.controllers.auth;

import gd.software.financial_manager.infrastructure.dtos.AuthResponse;
import gd.software.financial_manager.infrastructure.dtos.GoogleLoginRequest;
import gd.software.financial_manager.infrastructure.dtos.LoginRequest;
import gd.software.financial_manager.domain.usecase.auth.PasswordResetService;
import gd.software.financial_manager.infrastructure.dtos.ForgotPasswordRequest;
import gd.software.financial_manager.infrastructure.dtos.RefreshTokenRequest;
import gd.software.financial_manager.infrastructure.dtos.ResetPasswordRequest;
import gd.software.financial_manager.infrastructure.persistence.relational.RefreshTokenRow;
import gd.software.financial_manager.infrastructure.persistence.relational.UserRow;
import gd.software.financial_manager.infrastructure.persistence.repository.UserRepository;
import gd.software.financial_manager.infrastructure.services.AuthCookieService;
import gd.software.financial_manager.infrastructure.utils.GoogleTokenValidator;
import gd.software.financial_manager.infrastructure.utils.JwtUtil;
import gd.software.financial_manager.infrastructure.utils.PasswordUtil;
import gd.software.financial_manager.infrastructure.utils.RefreshTokenService;
import gd.software.financial_manager.infrastructure.dtos.SessionDTO;
import gd.software.financial_manager.infrastructure.utils.SecurityUtils;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/auth")
public class AuthEndpoints {

    private static final Logger logger = LoggerFactory.getLogger(AuthEndpoints.class);

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private GoogleTokenValidator googleTokenValidator;

    @Autowired
    private RefreshTokenService refreshTokenService;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private AuthCookieService authCookieService;

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        logger.info("Login attempt for email {}.", request.email());

        UserRow user = userRepository.findByEmail(request.email()).orElse(null);

        if (user == null || user.getPassword() == null
                || !PasswordUtil.matches(request.password(), user.getPassword())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        return authResponse(user);
    }

    @PostMapping("/google")
    public ResponseEntity<AuthResponse> googleLogin(@Valid @RequestBody GoogleLoginRequest request) {
        logger.info("Google login attempt.");

        GoogleTokenValidator.GoogleUserInfo userInfo = googleTokenValidator.validate(request.accessToken());
        if (userInfo == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        Optional<UserRow> existingByProvider = userRepository
                .findByProviderAndProviderId("google", userInfo.sub());

        UserRow user;
        if (existingByProvider.isPresent()) {
            user = existingByProvider.get();
        } else {
            Optional<UserRow> existingByEmail = userRepository.findByEmail(userInfo.email());
            if (existingByEmail.isPresent()) {
                user = existingByEmail.get();
                user.setProvider("google");
                user.setProviderId(userInfo.sub());
                user = userRepository.save(user);
            } else {
                user = userRepository.save(UserRow.builder()
                        .email(userInfo.email())
                        .provider("google")
                        .providerId(userInfo.sub())
                        .build());
            }
        }

        return authResponse(user);
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(@RequestBody(required = false) @Valid RefreshTokenRequest request,
                                                @CookieValue(name = AuthCookieService.REFRESH_COOKIE, required = false) String refreshCookie) {
        String rawToken = request != null && request.refreshToken() != null && !request.refreshToken().isBlank()
                ? request.refreshToken()
                : refreshCookie;
        if (rawToken == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return refreshTokenService.rotate(rawToken)
                .map(rotated -> {
                    UserRow user = rotated.getUser();
                    String newRefreshToken = refreshTokenService.create(user);
                    String token = jwtUtil.generateToken(user.getId().toString(), user.getEmail());
                    AuthResponse body = new AuthResponse(token, newRefreshToken, user.getId().toString(), user.getEmail());
                    return ResponseEntity.ok()
                            .header(HttpHeaders.SET_COOKIE, authCookieService.accessTokenCookie(token).toString())
                            .header(HttpHeaders.SET_COOKIE, authCookieService.refreshTokenCookie(newRefreshToken).toString())
                            .body(body);
                })
                .orElse(ResponseEntity.status(HttpStatus.UNAUTHORIZED).build());
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<java.util.Map<String, String>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        passwordResetService.requestReset(request.email());
        return ResponseEntity.ok(java.util.Map.of("message", "If the email exists, a reset link was sent."));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<java.util.Map<String, String>> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        passwordResetService.resetPassword(request.token(), request.newPassword());
        return ResponseEntity.ok(java.util.Map.of("message", "Password reset successfully."));
    }

    @Autowired
    private PasswordResetService passwordResetService;

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@RequestBody(required = false) @Valid RefreshTokenRequest request,
                                       @CookieValue(name = AuthCookieService.REFRESH_COOKIE, required = false) String refreshCookie) {
        String rawToken = request != null && request.refreshToken() != null && !request.refreshToken().isBlank()
                ? request.refreshToken()
                : refreshCookie;
        if (rawToken != null) {
            refreshTokenService.revoke(rawToken);
        }
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, authCookieService.expiredAccessTokenCookie().toString())
                .header(HttpHeaders.SET_COOKIE, authCookieService.expiredRefreshTokenCookie().toString())
                .build();
    }

    @GetMapping("/sessions")
    public ResponseEntity<List<SessionDTO>> sessions(
            @CookieValue(name = AuthCookieService.REFRESH_COOKIE, required = false) String refreshCookie) {
        UserRow user = currentUser();
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        List<SessionDTO> sessions = refreshTokenService.activeSessions(user).stream()
                .map(token -> new SessionDTO(token.getId(), token.getCreatedAt(), token.getExpiresAt(),
                        refreshCookie != null && token.getTokenHash().equals(RefreshTokenService.hash(refreshCookie))))
                .toList();
        return ResponseEntity.ok(sessions);
    }

    @DeleteMapping("/sessions/{id}")
    public ResponseEntity<Void> revokeSession(@PathVariable UUID id) {
        UserRow user = currentUser();
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return refreshTokenService.revokeById(user, id)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    @DeleteMapping("/sessions")
    public ResponseEntity<Void> revokeAllSessions() {
        UserRow user = currentUser();
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        refreshTokenService.revokeAll(user);
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, authCookieService.expiredAccessTokenCookie().toString())
                .header(HttpHeaders.SET_COOKIE, authCookieService.expiredRefreshTokenCookie().toString())
                .build();
    }

    private UserRow currentUser() {
        UUID userId = SecurityUtils.currentUserId();
        return userId == null ? null : userRepository.findById(userId).orElse(null);
    }

    private ResponseEntity<AuthResponse> authResponse(UserRow user) {
        AuthResponse body = buildAuthResponse(user);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, authCookieService.accessTokenCookie(body.token()).toString())
                .header(HttpHeaders.SET_COOKIE, authCookieService.refreshTokenCookie(body.refreshToken()).toString())
                .body(body);
    }

    private AuthResponse buildAuthResponse(UserRow user) {
        String token = jwtUtil.generateToken(user.getId().toString(), user.getEmail());
        String refreshToken = refreshTokenService.create(user);
        return new AuthResponse(token, refreshToken, user.getId().toString(), user.getEmail());
    }
}
