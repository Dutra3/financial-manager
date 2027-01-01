package gd.software.financial_manager.infrastructure.persistence.repository;

import gd.software.financial_manager.infrastructure.persistence.relational.CategoryTypeRow;
import gd.software.financial_manager.infrastructure.persistence.relational.TransactionRow;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public interface TransactionRepository extends JpaRepository<TransactionRow, UUID> {

    List<TransactionRow> findByUserId(UUID id);

    List<TransactionRow> findByRecurringGroupIdAndUserId(UUID recurringGroupId, UUID userId);

    Page<TransactionRow> findByUserId(UUID id, Pageable pageable);

    // Native on purpose: @SQLRestriction hides soft-deleted rows from entity queries,
    // but those rows still hold the foreign key to the account.
    @Query(value = "SELECT COUNT(*) FROM gd_transaction WHERE account_id = :accountId", nativeQuery = true)
    long countAllByAccountId(@Param("accountId") UUID accountId);

    @Query("SELECT t.externalId FROM TransactionRow t WHERE t.user.id = :userId AND t.account.id = :accountId AND t.externalId IS NOT NULL")
    List<String> findExternalIds(@Param("userId") UUID userId, @Param("accountId") UUID accountId);

    // Excludes the internal "Transfer" category (see TransferBetweenAccounts):
    // moving money between a user's own accounts is not income or expense,
    // and counting both legs would inflate credits and debits in dashboards
    // even though they net out to zero.
    @Query(value = """
            SELECT transaction.amount FROM TransactionRow transaction
            WHERE transaction.user.id = :id
            AND transaction.category.type = :type
            AND transaction.category.name <> 'Transfer'
            """)
    List<BigDecimal> findByUserIdAndType(@Param("id") UUID id, @Param("type") CategoryTypeRow type);
}
