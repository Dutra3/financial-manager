package gd.software.financial_manager.domain.usecase.transaction;

import gd.software.financial_manager.domain.model.Category;
import gd.software.financial_manager.domain.model.Transaction;
import gd.software.financial_manager.domain.usecase.collections.AllCategories;
import gd.software.financial_manager.domain.usecase.collections.AllTransactions;
import gd.software.financial_manager.infrastructure.utils.SecurityUtils;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class UpdateRecurringSeries {

    private static final Logger logger = LoggerFactory.getLogger(UpdateRecurringSeries.class);

    private final AllTransactions allTransactions;
    private final AllCategories allCategories;

    public UpdateRecurringSeries(AllTransactions allTransactions, AllCategories allCategories) {
        this.allTransactions = allTransactions;
        this.allCategories = allCategories;
    }

    @Transactional
    public int use(UUID groupId, UUID userId, String name, String description, BigDecimal amount,
                   UUID categoryId, UUID accountId, LocalDate fromDate) {
        Category category = allCategories.by(categoryId)
                .orElseThrow(() -> new EntityNotFoundException("Category not found with id " + categoryId));

        UUID owner = SecurityUtils.resolveUserId(userId);
        List<Transaction> occurrences = allTransactions.byRecurringGroup(groupId, owner).stream()
                .filter(t -> fromDate == null || !t.paymentDate().isBefore(fromDate))
                .toList();

        for (Transaction t : occurrences) {
            t.setName(name);
            t.setDescription(description);
            t.setAmount(amount);
            t.setCategory(category);
            t.setAccountId(accountId);
            allTransactions.save(t);
        }

        logger.info("Updated {} occurrences of recurring group {} for user {}.", occurrences.size(), groupId, owner);
        return occurrences.size();
    }
}
