package gd.software.financial_manager.infrastructure.dtos;

import gd.software.financial_manager.domain.model.Category;
import gd.software.financial_manager.domain.model.ImportRule;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record ImportRuleDTO(
        UUID id,
        UUID accountId,
        @NotNull ImportRule.MatchType matchType,
        @NotBlank @Size(max = 100) String pattern,
        @NotNull ImportRule.Direction direction,
        @NotNull UUID categoryId
) {
    public ImportRule toDomain() {
        return new ImportRule(id, null, accountId, matchType, pattern, direction, new Category(categoryId));
    }
}
