package gd.software.financial_manager.domain.usecase.importrule;

import gd.software.financial_manager.domain.model.Account;
import gd.software.financial_manager.domain.model.Category;
import gd.software.financial_manager.domain.model.ImportRule;
import gd.software.financial_manager.domain.usecase.collections.AllAccounts;
import gd.software.financial_manager.domain.usecase.collections.AllCategories;
import gd.software.financial_manager.domain.usecase.collections.AllImportRules;
import gd.software.financial_manager.infrastructure.utils.SecurityUtils;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
public class ImportRules {

    private static final Logger logger = LoggerFactory.getLogger(ImportRules.class);

    private final AllImportRules allImportRules;
    private final AllCategories allCategories;
    private final AllAccounts allAccounts;

    public ImportRules(AllImportRules allImportRules, AllCategories allCategories, AllAccounts allAccounts) {
        this.allImportRules = allImportRules;
        this.allCategories = allCategories;
        this.allAccounts = allAccounts;
    }

    public ImportRule save(ImportRule rule) {
        UUID userId = SecurityUtils.currentUserId();

        if (rule.pattern() == null || rule.pattern().isBlank()) {
            throw new IllegalArgumentException("The rule pattern cannot be empty.");
        }
        if (rule.matchType() == null || rule.direction() == null || rule.category() == null) {
            throw new IllegalArgumentException("Match type, direction and category are required.");
        }

        UUID categoryId = rule.category().id();
        Category category = allCategories.by(categoryId)
                .orElseThrow(() -> new EntityNotFoundException("Category not found with id " + categoryId));
        UUID accountId = rule.accountId();
        ImportRule normalized = new ImportRule(rule.id(), userId, accountId, rule.matchType(),
                rule.pattern().trim(), rule.direction(), category);

        if (accountId != null) {
            Account account = allAccounts.byId(accountId)
                    .orElseThrow(() -> new EntityNotFoundException("Account not found with id " + accountId));
            SecurityUtils.requireOwner(account.userId());
        }

        ImportRule saved = allImportRules.save(normalized);
        logger.info("Saved import rule {} for user {}.", saved.id(), userId);
        return saved;
    }

    public List<ImportRule> fetch(UUID accountId) {
        UUID userId = SecurityUtils.currentUserId();
        return allImportRules.byUserId(userId).stream()
                .filter(rule -> rule.accountId() == null || rule.accountId().equals(accountId))
                .toList();
    }

    public void remove(UUID id) {
        ImportRule rule = allImportRules.byId(id)
                .orElseThrow(() -> new EntityNotFoundException("Import rule not found with id " + id));
        SecurityUtils.requireOwner(rule.userId());
        allImportRules.remove(id);
        logger.info("Removed import rule {}.", id);
    }
}
