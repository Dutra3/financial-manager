package gd.software.financial_manager.domain.usecase.goal;

import gd.software.financial_manager.domain.model.Category;
import gd.software.financial_manager.domain.model.CategoryType;
import gd.software.financial_manager.domain.model.Goal;
import gd.software.financial_manager.domain.model.Transaction;
import gd.software.financial_manager.domain.usecase.collections.AllCategories;
import gd.software.financial_manager.domain.usecase.collections.AllGoals;
import gd.software.financial_manager.domain.usecase.collections.AllTransactions;
import jakarta.persistence.EntityNotFoundException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ContributeToGoalTest {

    @Mock
    private AllGoals allGoals;

    @Mock
    private AllTransactions allTransactions;

    @Mock
    private AllCategories allCategories;

    @InjectMocks
    private ContributeToGoal contributeToGoal;

    private static final UUID USER_ID = UUID.randomUUID();
    private static final UUID GOAL_ID = UUID.randomUUID();

    private Goal goal(BigDecimal saved, BigDecimal target) {
        return new Goal(GOAL_ID, "Emergency Fund", null, null, target, saved, false, USER_ID);
    }

    @Test
    void should_increment_saved_amount_and_create_debit_transaction() {
        Goal g = goal(new BigDecimal("400"), new BigDecimal("1000"));
        when(allGoals.byId(GOAL_ID)).thenReturn(Optional.of(g));
        when(allCategories.all()).thenReturn(List.of());
        when(allCategories.save(any(Category.class)))
                .thenAnswer(inv -> new Category(UUID.randomUUID(), "Goal Contribution", CategoryType.DEBIT));
        when(allGoals.save(any(Goal.class))).thenAnswer(inv -> inv.getArgument(0));
        when(allTransactions.save(any(Transaction.class))).thenAnswer(inv -> inv.getArgument(0));

        Goal result = contributeToGoal.use(GOAL_ID, new BigDecimal("100"), null,
                LocalDate.of(2025, 2, 1), "Monthly aporte");

        assertThat(result.savedAmount()).isEqualByComparingTo("500");
        assertThat(result.isAchieved()).isFalse();

        ArgumentCaptor<Transaction> captor = ArgumentCaptor.forClass(Transaction.class);
        verify(allTransactions).save(captor.capture());
        Transaction tx = captor.getValue();
        assertThat(tx.amount()).isEqualByComparingTo("100");
        assertThat(tx.category().type()).isEqualTo(CategoryType.DEBIT);
        assertThat(tx.userId()).isEqualTo(USER_ID);
        assertThat(tx.paymentDate()).isEqualTo(LocalDate.of(2025, 2, 1));
    }

    @Test
    void should_mark_goal_achieved_when_target_reached() {
        Goal g = goal(new BigDecimal("900"), new BigDecimal("1000"));
        when(allGoals.byId(GOAL_ID)).thenReturn(Optional.of(g));
        when(allCategories.all()).thenReturn(List.of(
                new Category(UUID.randomUUID(), "Goal Contribution", CategoryType.DEBIT)));
        when(allGoals.save(any(Goal.class))).thenAnswer(inv -> inv.getArgument(0));
        when(allTransactions.save(any(Transaction.class))).thenAnswer(inv -> inv.getArgument(0));

        Goal result = contributeToGoal.use(GOAL_ID, new BigDecimal("200"), null, null, null);

        assertThat(result.savedAmount()).isEqualByComparingTo("1100");
        assertThat(result.isAchieved()).isTrue();
    }

    @Test
    void should_reject_non_positive_amount() {
        assertThatThrownBy(() -> contributeToGoal.use(GOAL_ID, BigDecimal.ZERO, null, null, null))
                .isInstanceOf(IllegalArgumentException.class);
        verifyNoInteractions(allGoals);
    }

    @Test
    void should_throw_when_goal_not_found() {
        when(allGoals.byId(GOAL_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> contributeToGoal.use(GOAL_ID, new BigDecimal("10"), null, null, null))
                .isInstanceOf(EntityNotFoundException.class);
    }
}
