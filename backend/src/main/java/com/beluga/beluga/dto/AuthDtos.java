package com.beluga.beluga.dto;

import com.beluga.beluga.domain.enums.AccountStatus;
import com.beluga.beluga.domain.enums.ProviderType;
import com.beluga.beluga.domain.enums.UserRole;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public final class AuthDtos {

    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank @Email String email,
            @Pattern(regexp = "^[a-zA-Z0-9._-]{3,30}$", message = "Username must be 3-30 characters (letters, numbers, ., _, -).") String username,
            @NotBlank @Size(min = 8, max = 100) String password,
            @NotNull UserRole role,
            @NotBlank String fullName,
            String primaryPhone,
            String secondaryPhone,
            LocalDate dateOfBirth,
            String lastQualification,
            String employmentStatus,
            String employer,
            String currentJobRole,
            String ownerName,
            ProviderType providerType,
            String websiteUrl,
            @Valid CommonDtos.AddressDto address
    ) {}

    public record LoginRequest(
            @NotBlank String email,
            @NotBlank String password
    ) {}

    public record AuthUserDto(
            String id,
            String email,
            String username,
            UserRole role,
            AccountStatus status,
            String displayName
    ) {}

    public record AuthResponse(
            AuthUserDto user,
            String accessToken,
            String message
    ) {}

    public record AuthSession(
            AuthResponse response,
            String refreshToken
    ) {}
}
