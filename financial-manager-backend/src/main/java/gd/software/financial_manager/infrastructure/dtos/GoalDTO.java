package gd.software.financial_manager.infrastructure.dtos;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record GoalDTO(
        UUID id,
        @NotBlank String name,
        String description,
        LocalDate targetDate,
        @NotNull BigDecimal targetAmount,
        BigDecimal savedAmount,
        Boolean isAchieved
) {}
