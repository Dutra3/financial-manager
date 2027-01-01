package gd.software.financial_manager.domain.usecase.transaction;

import gd.software.financial_manager.domain.model.Account;
import gd.software.financial_manager.domain.model.Category;
import gd.software.financial_manager.domain.model.Transaction;
import gd.software.financial_manager.domain.usecase.collections.AllAccounts;
import gd.software.financial_manager.domain.usecase.dashboard.MonthlyClosingArchive;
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
import java.time.YearMonth;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class ImportTransactions {

    private static final Logger logger = LoggerFactory.getLogger(ImportTransactions.class);

    public record Row(String name, String description, BigDecimal amount, LocalDate paymentDate, UUID categoryId,
                      String externalId) {}

    public record Result(int imported, int skipped) {}

    private final AllTransactions allTransactions;
    private final AllCategories allCategories;
    private final AllAccounts allAccounts;
    private final MonthlyClosingArchive monthlyClosingArchive;

    public ImportTransactions(AllTransactions allTransactions, AllCategories allCategories, AllAccounts allAccounts,
                              MonthlyClosingArchive monthlyClosingArchive) {
        this.allTransactions = allTransactions;
        this.allCategories = allCategories;
        this.allAccounts = allAccounts;
        this.monthlyClosingArchive = monthlyClosingArchive;
    }

    @Transactional
    public Result use(UUID userId, UUID accountId, List<Row> rows) {
        UUID owner = SecurityUtils.resolveUserId(userId);

        if (accountId == null) {
            throw new IllegalArgumentException("An account is required to import transactions.");
        }
        Account account = allAccounts.byId(accountId)
                .orElseThrow(() -> new EntityNotFoundException("Account not found with id " + accountId));
        SecurityUtils.requireOwner(account.userId());

        Map<UUID, Category> categories = new HashMap<>();
        for (UUID categoryId : rows.stream().map(Row::categoryId).collect(java.util.stream.Collectors.toSet())) {
            categories.put(categoryId, allCategories.by(categoryId)
                    .orElseThrow(() -> new EntityNotFoundException("Category not found with id " + categoryId)));
        }

        // The bank's FITID is the authoritative identity of a statement line and is only
        // unique within one account, hence the (user, account, externalId) scope. Lines
        // without one fall back to date+name+amount, where each existing transaction
        // absorbs at most one identical row so two real identical purchases in one file
        // are both kept.
        Set<String> knownExternalIds = allTransactions.externalIdsBy(owner, accountId);
        Map<String, Integer> existing = new HashMap<>();
        for (Transaction t : allTransactions.allBy(owner)) {
            if (t.externalId() == null) {
                existing.merge(key(t.name(), t.amount(), t.paymentDate()), 1, Integer::sum);
            }
        }

        int imported = 0;
        int skipped = 0;
        for (Row row : rows) {
            if (row.amount() == null || row.amount().signum() <= 0) {
                throw new IllegalArgumentException("Imported amounts must be positive.");
            }
            if (monthlyClosingArchive.isClosed(owner, YearMonth.from(row.paymentDate()))) {
                skipped++;
                continue;
            }
            String externalId = row.externalId() == null || row.externalId().isBlank() ? null : row.externalId().trim();
            if (externalId != null) {
                if (!knownExternalIds.add(externalId)) {
                    skipped++;
                    continue;
                }
            } else {
                String key = key(row.name(), row.amount(), row.paymentDate());
                if (existing.getOrDefault(key, 0) > 0) {
                    existing.merge(key, -1, Integer::sum);
                    skipped++;
                    continue;
                }
            }
            Transaction transaction = new Transaction(null, row.name(), row.description(), row.amount(),
                    row.paymentDate(), categories.get(row.categoryId()), owner, accountId);
            transaction.setExternalId(externalId);
            allTransactions.save(transaction);
            imported++;
        }

        logger.info("Imported {} transactions ({} duplicates skipped) for user {}.", imported, skipped, owner);
        return new Result(imported, skipped);
    }

    private String key(String name, BigDecimal amount, LocalDate date) {
        return date + "|" + (name == null ? "" : name.trim().toLowerCase()) + "|" + amount.stripTrailingZeros().toPlainString();
    }
}
