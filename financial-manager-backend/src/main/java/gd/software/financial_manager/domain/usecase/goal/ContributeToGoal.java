package gd.software.financial_manager.domain.usecase.goal;

import gd.software.financial_manager.domain.model.Category;
import gd.software.financial_manager.domain.model.CategoryType;
import gd.software.financial_manager.domain.model.Goal;
import gd.software.financial_manager.domain.model.Transaction;
import gd.software.financial_manager.domain.usecase.collections.AllCategories;
import gd.software.financial_manager.domain.usecase.collections.AllGoals;
import gd.software.financial_manager.domain.usecase.collections.AllTransactions;
import gd.software.financial_manager.infrastructure.utils.SecurityUtils;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Service
public class ContributeToGoal {

    private static final Logger logger = LoggerFactory.getLogger(ContributeToGoal.class);
    private static final String CONTRIBUTION_CATEGORY = "Goal Contribution";

    private final AllGoals allGoals;
    private final AllTransactions allTransactions;
    private final AllCategories allCategories;

    public ContributeToGoal(AllGoals allGoals, AllTransactions allTransactions, AllCategories allCategories) {
        this.allGoals = allGoals;
        this.allTransactions = allTransactions;
        this.allCategories = allCategories;
    }

    @Transactional
    public Goal use(UUID goalId, BigDecimal amount, UUID accountId, LocalDate date, String description) {
        if (amount == null || amount.signum() <= 0) {
            throw new IllegalArgumentException("Contribution amount must be positive.");
        }

        Goal goal = allGoals.byId(goalId)
                .orElseThrow(() -> new EntityNotFoundException("Goal not found with id " + goalId));
        SecurityUtils.requireOwner(goal.userId());

        BigDecimal newSaved = goal.savedAmount().add(amount);
        goal.setSavedAmount(newSaved);
        goal.setIsAchieved(newSaved.compareTo(goal.targetAmount()) >= 0);
        Goal saved = allGoals.save(goal);

        Category category = contributionCategory();
        String label = "Contribution to " + goal.name();
        allTransactions.save(new Transaction(null, label,
                description != null ? description : label, amount,
                date != null ? date : LocalDate.now(), category, goal.userId(), accountId));

        logger.info("Contributed {} to goal {} for user {}.", amount, goalId, goal.userId());
        return saved;
    }

    private Category contributionCategory() {
        return allCategories.all().stream()
                .filter(c -> c.name().equals(CONTRIBUTION_CATEGORY) && c.type() == CategoryType.DEBIT)
                .findFirst()
                .orElseGet(() -> allCategories.save(new Category(null, CONTRIBUTION_CATEGORY, CategoryType.DEBIT)));
    }
}
