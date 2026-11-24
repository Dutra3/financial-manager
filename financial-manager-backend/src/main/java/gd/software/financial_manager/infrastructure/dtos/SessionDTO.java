package gd.software.financial_manager.infrastructure.dtos;

import java.time.Instant;
import java.util.UUID;

public record SessionDTO(
        UUID id,
        Instant createdAt,
        Instant expiresAt,
        boolean current
) {}
