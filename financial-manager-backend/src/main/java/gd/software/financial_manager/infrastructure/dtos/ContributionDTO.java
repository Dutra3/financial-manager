package gd.software.financial_manager.infrastructure.dtos;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record ContributionDTO(
        @NotNull @Positive BigDecimal amount,
        UUID accountId,
        LocalDate date,
        String description
) {}
