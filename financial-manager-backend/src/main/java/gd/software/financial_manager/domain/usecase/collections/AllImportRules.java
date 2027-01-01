package gd.software.financial_manager.domain.usecase.collections;

import gd.software.financial_manager.domain.model.ImportRule;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AllImportRules {

    ImportRule save(ImportRule rule);

    List<ImportRule> byUserId(UUID userId);

    Optional<ImportRule> byId(UUID id);

    void remove(UUID id);
}
