package com.beluga.beluga.service;

import com.beluga.beluga.config.BelugaProperties;
import com.beluga.beluga.domain.entity.Address;
import com.beluga.beluga.domain.entity.CourseProvider;
import com.beluga.beluga.domain.entity.RefreshToken;
import com.beluga.beluga.domain.entity.Student;
import com.beluga.beluga.domain.entity.User;
import com.beluga.beluga.domain.enums.AccountStatus;
import com.beluga.beluga.domain.enums.ApprovalStatus;
import com.beluga.beluga.domain.enums.ProviderType;
import com.beluga.beluga.domain.enums.QualificationLevel;
import com.beluga.beluga.domain.enums.UserRole;
import com.beluga.beluga.dto.AuthDtos;
import com.beluga.beluga.exception.ApiException;
import com.beluga.beluga.repository.CourseProviderRepository;
import com.beluga.beluga.repository.RefreshTokenRepository;
import com.beluga.beluga.repository.StudentRepository;
import com.beluga.beluga.repository.UserRepository;
import com.beluga.beluga.security.CookieBearerTokenResolver;
import com.beluga.beluga.security.CurrentUserService;
import com.beluga.beluga.security.JwtService;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final CourseProviderRepository providerRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final CurrentUserService currentUserService;
    private final DtoMapper mapper;
    private final BelugaProperties properties;

    private final SecureRandom secureRandom = new SecureRandom();

    @Transactional
    public AuthDtos.AuthResponse register(AuthDtos.RegisterRequest request, HttpServletResponse response) {
        if (request.role() == UserRole.ADMIN) {
            throw ApiException.forbidden("ADMIN_REGISTRATION_FORBIDDEN", "Admin accounts cannot be self-registered.");
        }
        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw ApiException.conflict("An account with this email already exists.");
        }

        String resolvedUsername = resolveUniqueUsername(request.username(), normalizedEmail);

        AccountStatus initialStatus = request.role() == UserRole.COURSE_PROVIDER
                ? AccountStatus.PENDING_REVIEW
                : AccountStatus.ACTIVE;

        User user = userRepository.save(User.builder()
                .email(normalizedEmail)
                .username(resolvedUsername)
                .passwordHash(passwordEncoder.encode(request.password()))
                .role(request.role())
                .status(initialStatus)
                .build());

        Address address = mapper.toAddress(request.address());
        String phone = request.primaryPhone() != null && !request.primaryPhone().isBlank()
                ? request.primaryPhone().trim()
                : "+91-9000000000";

        if (request.role() == UserRole.STUDENT) {
            studentRepository.save(Student.builder()
                    .user(user)
                    .fullName(request.fullName().trim())
                    .dateOfBirth(request.dateOfBirth() != null ? request.dateOfBirth() : LocalDate.of(2002, 1, 1))
                    .lastQualification(QualificationLevel.fromValue(request.lastQualification()))
                    .primaryPhone(phone)
                    .secondaryPhone(request.secondaryPhone())
                    .employmentStatus(request.employmentStatus() != null ? request.employmentStatus().toUpperCase() : "STUDENT")
                    .employer(request.employer())
                    .currentJobRole(request.currentJobRole())
                    .presentAddress(address)
                    .permanentAddress(address)
                    .sameAsPresentAddress(true)
                    .build());

            String accessToken = issueSessionCookies(user, response);
            return new AuthDtos.AuthResponse(
                    toAuthUserDto(user, request.fullName().trim()),
                    accessToken,
                    "Registration successful."
            );
        }

        // COURSE_PROVIDER starts in PENDING_REVIEW
        String owner = request.ownerName() != null && !request.ownerName().isBlank()
                ? request.ownerName().trim()
                : request.fullName().trim();
        providerRepository.save(CourseProvider.builder()
                .user(user)
                .name(request.fullName().trim())
                .ownerName(owner)
                .providerType(request.providerType() != null ? request.providerType() : ProviderType.PRIVATE)
                .primaryPhone(phone)
                .secondaryPhone(request.secondaryPhone())
                .websiteUrl(validateWebsiteUrl(request.websiteUrl()))
                .address(address)
                .approvalStatus(ApprovalStatus.PENDING_REVIEW)
                .build());

        return new AuthDtos.AuthResponse(
                toAuthUserDto(user, request.fullName().trim()),
                null,
                "Provider account created and awaiting admin approval."
        );
    }

    @Transactional
    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest request, HttpServletResponse response) {
        String identifier = request.email().trim();
        User user = userRepository.findByEmailIgnoreCase(identifier)
                .or(() -> userRepository.findByUsernameIgnoreCase(identifier))
                .orElseThrow(() -> ApiException.unauthorized("Invalid email or password"));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw ApiException.unauthorized("Invalid email or password");
        }

        currentUserService.enforceActiveAccount(user);
        String accessToken = issueSessionCookies(user, response);
        return new AuthDtos.AuthResponse(
                toAuthUserDto(user, resolveDisplayName(user)),
                accessToken,
                "Login successful."
        );
    }

    @Transactional
    public AuthDtos.AuthResponse refresh(String rawRefreshToken, HttpServletResponse response) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw ApiException.unauthorized("Refresh token is missing.");
        }
        String tokenHash = sha256Hex(rawRefreshToken);
        RefreshToken existing = refreshTokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> ApiException.unauthorized("Invalid refresh token."));

        if (existing.getRevokedAt() != null || existing.getExpiresAt().isBefore(Instant.now())) {
            throw ApiException.unauthorized("Refresh token is expired or revoked.");
        }

        User user = existing.getUser();
        currentUserService.enforceActiveAccount(user);

        String newRawRefresh = generateOpaqueToken();
        RefreshToken rotated = refreshTokenRepository.save(RefreshToken.builder()
                .user(user)
                .tokenHash(sha256Hex(newRawRefresh))
                .expiresAt(Instant.now().plus(properties.getSecurity().getRefreshTokenDays(), ChronoUnit.DAYS))
                .build());

        existing.setRevokedAt(Instant.now());
        existing.setReplacedByTokenId(rotated.getId());
        refreshTokenRepository.save(existing);

        String accessToken = jwtService.generateAccessToken(user);
        setCookies(response, accessToken, newRawRefresh);
        return new AuthDtos.AuthResponse(
                toAuthUserDto(user, resolveDisplayName(user)),
                accessToken,
                "Session refreshed."
        );
    }

    @Transactional
    public void logout(HttpServletResponse response) {
        User user = currentUserService.requireAuthenticatedUser();
        refreshTokenRepository.revokeAllActiveForUser(user.getId(), Instant.now());
        clearCookies(response);
    }

    public AuthDtos.AuthUserDto me() {
        User user = currentUserService.requireAuthenticatedUser();
        return toAuthUserDto(user, resolveDisplayName(user));
    }

    @Transactional(readOnly = true)
    public boolean isUsernameAvailable(String username) {
        if (username == null) {
            return false;
        }
        String normalized = username.trim().toLowerCase();
        if (!normalized.matches("^[a-z0-9._-]{3,30}$")) {
            return false;
        }
        return !userRepository.existsByUsernameIgnoreCase(normalized);
    }

    private String issueSessionCookies(User user, HttpServletResponse response) {
        String accessToken = jwtService.generateAccessToken(user);
        String rawRefresh = generateOpaqueToken();
        refreshTokenRepository.save(RefreshToken.builder()
                .user(user)
                .tokenHash(sha256Hex(rawRefresh))
                .expiresAt(Instant.now().plus(properties.getSecurity().getRefreshTokenDays(), ChronoUnit.DAYS))
                .build());
        setCookies(response, accessToken, rawRefresh);
        return accessToken;
    }

    private void setCookies(HttpServletResponse response, String accessToken, String refreshToken) {
        boolean secure = properties.getSecurity().isCookieSecure();
        ResponseCookie accessCookie = ResponseCookie.from(CookieBearerTokenResolver.ACCESS_COOKIE_NAME, accessToken)
                .httpOnly(true)
                .secure(secure)
                .sameSite("Lax")
                .path("/")
                .maxAge(Duration.ofMinutes(properties.getSecurity().getAccessTokenMinutes()))
                .build();
        ResponseCookie refreshCookie = ResponseCookie.from(CookieBearerTokenResolver.REFRESH_COOKIE_NAME, refreshToken)
                .httpOnly(true)
                .secure(secure)
                .sameSite("Lax")
                .path("/api/v1/auth")
                .maxAge(Duration.ofDays(properties.getSecurity().getRefreshTokenDays()))
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, accessCookie.toString());
        response.addHeader(HttpHeaders.SET_COOKIE, refreshCookie.toString());
    }

    private void clearCookies(HttpServletResponse response) {
        boolean secure = properties.getSecurity().isCookieSecure();
        ResponseCookie accessCookie = ResponseCookie.from(CookieBearerTokenResolver.ACCESS_COOKIE_NAME, "")
                .httpOnly(true)
                .secure(secure)
                .sameSite("Lax")
                .path("/")
                .maxAge(0)
                .build();
        ResponseCookie refreshCookie = ResponseCookie.from(CookieBearerTokenResolver.REFRESH_COOKIE_NAME, "")
                .httpOnly(true)
                .secure(secure)
                .sameSite("Lax")
                .path("/api/v1/auth")
                .maxAge(0)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, accessCookie.toString());
        response.addHeader(HttpHeaders.SET_COOKIE, refreshCookie.toString());
    }

    private String resolveDisplayName(User user) {
        return switch (user.getRole()) {
            case STUDENT -> studentRepository.findById(user.getId()).map(Student::getFullName).orElse(user.getEmail());
            case COURSE_PROVIDER -> providerRepository.findById(user.getId()).map(CourseProvider::getName).orElse(user.getEmail());
            case ADMIN -> "Beluga Admin";
        };
    }

    private AuthDtos.AuthUserDto toAuthUserDto(User user, String displayName) {
        return new AuthDtos.AuthUserDto(
                String.valueOf(user.getId()),
                user.getEmail(),
                user.getUsername(),
                user.getRole(),
                user.getStatus(),
                displayName
        );
    }

    private String resolveUniqueUsername(String requestedUsername, String email) {
        if (requestedUsername != null && !requestedUsername.isBlank()) {
            String normalized = requestedUsername.trim().toLowerCase();
            if (userRepository.existsByUsernameIgnoreCase(normalized)) {
                throw ApiException.conflict("This username is already taken.");
            }
            return normalized;
        }
        String base = email.substring(0, email.indexOf('@'))
                .replaceAll("[^a-zA-Z0-9._-]", "");
        if (base.length() < 3) {
            base = "user_" + base;
        }
        String candidate = base;
        int suffix = 1;
        while (userRepository.existsByUsernameIgnoreCase(candidate)) {
            candidate = base + suffix++;
        }
        return candidate;
    }

    private String validateWebsiteUrl(String url) {
        if (url == null || url.isBlank()) {
            return null;
        }
        String trimmed = url.trim();
        if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
            throw ApiException.badRequest("websiteUrl must use http:// or https://");
        }
        return trimmed;
    }

    private String generateOpaqueToken() {
        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String sha256Hex(String value) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }
}
