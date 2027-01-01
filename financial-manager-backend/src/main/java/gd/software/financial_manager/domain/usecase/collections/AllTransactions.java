package gd.software.financial_manager.domain.usecase.collections;

import gd.software.financial_manager.domain.model.CategoryType;
import gd.software.financial_manager.domain.model.Installment;
import gd.software.financial_manager.domain.model.Transaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

public interface AllTransactions {

    Transaction save(Transaction transaction);

    List<Transaction> allBy(UUID id);
    Page<Transaction> allBy(UUID id, Pageable pageable);

    void remove(UUID id);

    List<Transaction> byRecurringGroup(UUID recurringGroupId, UUID userId);

    int removeByRecurringGroup(UUID recurringGroupId, UUID userId, LocalDate fromDate);

    List<Installment> byUserIdAndType(UUID id, CategoryType type);

    Optional<Transaction> byId(UUID id);

    boolean existsByAccount(UUID accountId);

    Set<String> externalIdsBy(UUID userId, UUID accountId);
}
