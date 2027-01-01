package gd.software.financial_manager.infrastructure.dtos;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record ImportTransactionsDTO(
        @NotNull UUID accountId,
        @NotEmpty @Size(max = 1000) @Valid List<Row> rows
) {
    public record Row(
            @NotBlank String name,
            String description,
            @NotNull @DecimalMin(value = "0.00", inclusive = false) BigDecimal amount,
            @NotNull LocalDate paymentDate,
            @NotNull UUID categoryId,
            @Size(max = 100) String externalId
    ) {}
}
