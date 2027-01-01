package gd.software.financial_manager.domain.usecase.dashboard;

import gd.software.financial_manager.domain.model.BudgetAlert;
import gd.software.financial_manager.domain.model.Category;
import gd.software.financial_manager.domain.model.CategoryType;
import gd.software.financial_manager.domain.model.Transaction;
import gd.software.financial_manager.domain.usecase.budget.BudgetAlerts;
import gd.software.financial_manager.domain.usecase.collections.AllTransactions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MonthlyClosingTest {

    @Mock
    private AllTransactions allTransactions;

    @Mock
    private BudgetAlerts budgetAlerts;

    @InjectMocks
    private MonthlyClosing monthlyClosing;

    private static final UUID USER_ID = UUID.randomUUID();
    private static final Category SALARY = new Category(UUID.randomUUID(), "Salary", CategoryType.CREDIT);
    private static final Category FOOD = new Category(UUID.randomUUID(), "Food", CategoryType.DEBIT);
    private static final Category RENT = new Category(UUID.randomUUID(), "Rent", CategoryType.DEBIT);
    private static final Category TRANSFER_OUT = new Category(UUID.randomUUID(), "Transfer", CategoryType.DEBIT);
    private static final Category TRANSFER_IN = new Category(UUID.randomUUID(), "Transfer", CategoryType.CREDIT);

    private Transaction tx(String amount, LocalDate date, Category category) {
        return new Transaction(UUID.randomUUID(), "tx", "", new BigDecimal(amount), date, category, USER_ID);
    }

    @Test
    void should_summarize_month_excluding_transfers_and_other_months() {
        when(allTransactions.allBy(USER_ID)).thenReturn(List.of(
                tx("5000.00", LocalDate.of(2026, 11, 5), SALARY),
                tx("1500.00", LocalDate.of(2026, 11, 6), RENT),
                tx("500.00", LocalDate.of(2026, 11, 10), FOOD),
                tx("9999.00", LocalDate.of(2026, 11, 12), TRANSFER_OUT),
                tx("9999.00", LocalDate.of(2026, 11, 12), TRANSFER_IN),
                tx("4000.00", LocalDate.of(2026, 10, 5), SALARY),
                tx("800.00", LocalDate.of(2026, 10, 9), FOOD),
                tx("700.00", LocalDate.of(2026, 12, 1), FOOD)));
        when(budgetAlerts.forUserAndMonth(USER_ID, 11, 2026)).thenReturn(List.of(
                new BudgetAlert(FOOD.id(), "Food", new BigDecimal("400"), new BigDecimal("500"),
                        new BigDecimal("125"), BudgetAlert.AlertStatus.EXCEEDED),
                new BudgetAlert(RENT.id(), "Rent", new BigDecimal("2000"), new BigDecimal("1500"),
                        new BigDecimal("75"), BudgetAlert.AlertStatus.OK)));

        MonthlyClosing.Summary summary = monthlyClosing.forUserAndMonth(USER_ID, 11, 2026);

        assertThat(summary.income()).isEqualByComparingTo("5000.00");
        assertThat(summary.expenses()).isEqualByComparingTo("2000.00");
        assertThat(summary.net()).isEqualByComparingTo("3000.00");
        assertThat(summary.savingsRate()).isEqualByComparingTo("60.0");
        assertThat(summary.previousIncome()).isEqualByComparingTo("4000.00");
        assertThat(summary.previousExpenses()).isEqualByComparingTo("800.00");
        assertThat(summary.transactionCount()).isEqualTo(3);
        assertThat(summary.topExpenses()).extracting(MonthlyClosing.CategorySpending::categoryName)
                .containsExactly("Rent", "Food");
        assertThat(summary.topExpenses().get(0).share()).isEqualByComparingTo("75.0");
        assertThat(summary.budgetsOk()).isEqualTo(1);
        assertThat(summary.budgetsExceeded()).isEqualTo(1);
        assertThat(summary.budgetsWarning()).isZero();
    }

    @Test
    void should_return_zeros_for_empty_month() {
        when(allTransactions.allBy(USER_ID)).thenReturn(List.of());
        when(budgetAlerts.forUserAndMonth(USER_ID, 1, 2026)).thenReturn(List.of());

        MonthlyClosing.Summary summary = monthlyClosing.forUserAndMonth(USER_ID, 1, 2026);

        assertThat(summary.income()).isEqualByComparingTo("0");
        assertThat(summary.savingsRate()).isEqualByComparingTo("0");
        assertThat(summary.topExpenses()).isEmpty();
    }
}
