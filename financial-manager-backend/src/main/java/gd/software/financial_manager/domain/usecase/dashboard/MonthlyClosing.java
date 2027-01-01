package gd.software.financial_manager.domain.usecase.dashboard;

import gd.software.financial_manager.domain.model.BudgetAlert;
import gd.software.financial_manager.domain.model.CategoryType;
import gd.software.financial_manager.domain.model.Transaction;
import gd.software.financial_manager.domain.usecase.budget.BudgetAlerts;
import gd.software.financial_manager.domain.usecase.collections.AllTransactions;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.YearMonth;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class MonthlyClosing {

    private static final Logger logger = LoggerFactory.getLogger(MonthlyClosing.class);
    private static final String TRANSFER_CATEGORY = "Transfer";
    private static final int TOP_CATEGORIES = 5;

    private final AllTransactions allTransactions;
    private final BudgetAlerts budgetAlerts;

    public MonthlyClosing(AllTransactions allTransactions, BudgetAlerts budgetAlerts) {
        this.allTransactions = allTransactions;
        this.budgetAlerts = budgetAlerts;
    }

    public record CategorySpending(String categoryName, BigDecimal amount, BigDecimal share) {}

    public record Summary(int month, int year, BigDecimal income, BigDecimal expenses, BigDecimal net,
                          BigDecimal savingsRate, BigDecimal previousIncome, BigDecimal previousExpenses,
                          int transactionCount, List<CategorySpending> topExpenses,
                          int budgetsOk, int budgetsWarning, int budgetsExceeded) {}

    public Summary forUserAndMonth(UUID userId, int month, int year) {
        logger.info("Building monthly closing for user {} on {}/{}.", userId, month, year);

        YearMonth current = YearMonth.of(year, month);
        YearMonth previous = current.minusMonths(1);

        List<Transaction> all = allTransactions.allBy(userId).stream()
                .filter(t -> t.category() != null && t.paymentDate() != null)
                .filter(t -> !TRANSFER_CATEGORY.equals(t.category().name()))
                .toList();

        List<Transaction> inMonth = all.stream().filter(t -> YearMonth.from(t.paymentDate()).equals(current)).toList();
        List<Transaction> inPrevious = all.stream().filter(t -> YearMonth.from(t.paymentDate()).equals(previous)).toList();

        BigDecimal income = total(inMonth, CategoryType.CREDIT);
        BigDecimal expenses = total(inMonth, CategoryType.DEBIT);
        BigDecimal net = income.subtract(expenses);
        BigDecimal savingsRate = income.signum() > 0
                ? net.multiply(new BigDecimal("100")).divide(income, 1, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        Map<String, BigDecimal> byCategory = inMonth.stream()
                .filter(t -> t.category().type() == CategoryType.DEBIT)
                .collect(Collectors.groupingBy(t -> t.category().name(),
                        Collectors.reducing(BigDecimal.ZERO, Transaction::amount, BigDecimal::add)));

        List<CategorySpending> topExpenses = byCategory.entrySet().stream()
                .sorted(Map.Entry.<String, BigDecimal>comparingByValue(Comparator.reverseOrder()))
                .limit(TOP_CATEGORIES)
                .map(e -> new CategorySpending(e.getKey(), e.getValue(), expenses.signum() > 0
                        ? e.getValue().multiply(new BigDecimal("100")).divide(expenses, 1, RoundingMode.HALF_UP)
                        : BigDecimal.ZERO))
                .toList();

        List<BudgetAlert> alerts = budgetAlerts.forUserAndMonth(userId, month, year);

        return new Summary(month, year, income, expenses, net, savingsRate,
                total(inPrevious, CategoryType.CREDIT), total(inPrevious, CategoryType.DEBIT),
                inMonth.size(), topExpenses,
                count(alerts, BudgetAlert.AlertStatus.OK),
                count(alerts, BudgetAlert.AlertStatus.WARNING),
                count(alerts, BudgetAlert.AlertStatus.EXCEEDED));
    }

    private BigDecimal total(List<Transaction> transactions, CategoryType type) {
        return transactions.stream()
                .filter(t -> t.category().type() == type)
                .map(Transaction::amount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private int count(List<BudgetAlert> alerts, BudgetAlert.AlertStatus status) {
        return (int) alerts.stream().filter(a -> a.status() == status).count();
    }
}
