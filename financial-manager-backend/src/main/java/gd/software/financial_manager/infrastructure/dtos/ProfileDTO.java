package gd.software.financial_manager.infrastructure.dtos;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record ProfileDTO(
        UUID id,
        @NotBlank String name,
        @NotBlank String profession,
        @NotNull @PositiveOrZero BigDecimal salary,
        @Min(1) @Max(31) Integer payDay,
        @NotNull @PositiveOrZero BigDecimal initialBalance,
        @NotNull @PositiveOrZero BigDecimal financialGoal,
        String currency,
        String theme
) {}
