package gd.software.financial_manager.infrastructure.persistence;

import gd.software.financial_manager.domain.model.Category;
import gd.software.financial_manager.domain.model.ImportRule;
import gd.software.financial_manager.domain.usecase.collections.AllImportRules;
import gd.software.financial_manager.infrastructure.persistence.relational.CategoryRow;
import gd.software.financial_manager.infrastructure.persistence.relational.ImportRuleRow;
import gd.software.financial_manager.infrastructure.persistence.repository.CategoryRepository;
import gd.software.financial_manager.infrastructure.persistence.repository.ImportRuleRepository;
import gd.software.financial_manager.infrastructure.persistence.repository.UserRepository;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Component
public class AllImportRulesPersistent implements AllImportRules {

    private final ImportRuleRepository repository;
    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;

    public AllImportRulesPersistent(ImportRuleRepository repository, UserRepository userRepository,
                                    CategoryRepository categoryRepository) {
        this.repository = repository;
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
    }

    @Override
    public ImportRule save(ImportRule rule) {
        ImportRuleRow row = new ImportRuleRow();
        row.setId(rule.id() != null ? rule.id() : UUID.randomUUID());
        row.setUser(userRepository.getReferenceById(rule.userId()));
        row.setAccountId(rule.accountId());
        row.setMatchType(rule.matchType());
        row.setPattern(rule.pattern());
        row.setDirection(rule.direction());
        row.setCategory(categoryRepository.getReferenceById(rule.category().id()));
        ImportRuleRow saved = repository.save(row);
        return toDomain(saved);
    }

    @Override
    public List<ImportRule> byUserId(UUID userId) {
        return repository.findByUser_Id(userId).stream().map(this::toDomain).toList();
    }

    @Override
    public Optional<ImportRule> byId(UUID id) {
        return repository.findById(id).map(this::toDomain);
    }

    @Override
    public void remove(UUID id) {
        repository.deleteById(id);
    }

    private ImportRule toDomain(ImportRuleRow row) {
        CategoryRow c = row.getCategory();
        Category category = new Category(c.getId(), c.getName(), gd.software.financial_manager.domain.model.CategoryType.valueOf(c.getType().name()));
        return new ImportRule(row.getId(), row.getUser().getId(),
                row.getAccountId(),
                row.getMatchType(), row.getPattern(), row.getDirection(), category);
    }
}
