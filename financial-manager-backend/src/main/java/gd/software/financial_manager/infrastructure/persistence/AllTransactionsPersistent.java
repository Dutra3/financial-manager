package gd.software.financial_manager.infrastructure.persistence;

import gd.software.financial_manager.domain.model.CategoryType;
import gd.software.financial_manager.domain.model.Installment;
import gd.software.financial_manager.domain.model.Transaction;
import gd.software.financial_manager.domain.usecase.collections.AllTransactions;
import gd.software.financial_manager.infrastructure.converts.RowToTransaction;
import gd.software.financial_manager.infrastructure.converts.TransactionToRow;
import gd.software.financial_manager.infrastructure.persistence.relational.CategoryTypeRow;
import gd.software.financial_manager.infrastructure.persistence.relational.TransactionRow;
import gd.software.financial_manager.infrastructure.persistence.repository.TransactionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Component
public class AllTransactionsPersistent implements AllTransactions {

    private static final Logger logger = LoggerFactory.getLogger(AllTransactionsPersistent.class);

    @Autowired
    TransactionRepository repository;

    @Override
    public Transaction save(Transaction transaction) {
        TransactionRow row = TransactionToRow.convert(transaction);

        if (row.getId() != null && repository.existsById(row.getId())) {
            TransactionRow existing = repository.findById(row.getId()).orElseThrow();
            row.setUser(existing.getUser());
        }

        logger.info("Save transaction {}", row.getName());
        TransactionRow savedTransaction = repository.save(row);

        return RowToTransaction.convert(savedTransaction);
    }

    @Override
    public Page<Transaction> allBy(UUID id, Pageable pageable) {
        return repository.findByUserId(id, pageable).map(RowToTransaction::convert);
    }

    @Override
    public List<Transaction> allBy(UUID id) {
        logger.info("Find all Transactions by User id {}.", id);
        return repository.findByUserId(id).stream().map(RowToTransaction::convert).toList();
    }

    @Override
    public void remove(UUID id) {
        logger.info("Remove Transaction by id {}.", id);
        repository.findById(id).ifPresent(row -> {
            row.setDeletedAt(Instant.now());
            repository.save(row);
        });
    }

    @Override
    public List<Transaction> byRecurringGroup(UUID recurringGroupId, UUID userId) {
        return repository.findByRecurringGroupIdAndUserId(recurringGroupId, userId).stream()
                .map(RowToTransaction::convert)
                .toList();
    }

    @Override
    public int removeByRecurringGroup(UUID recurringGroupId, UUID userId, LocalDate fromDate) {
        var rows = repository.findByRecurringGroupIdAndUserId(recurringGroupId, userId).stream()
                .filter(row -> fromDate == null || !row.getPaymentDate().isBefore(fromDate))
                .toList();
        Instant now = Instant.now();
        rows.forEach(row -> row.setDeletedAt(now));
        repository.saveAll(rows);
        return rows.size();
    }

    @Override
    public List<Installment> byUserIdAndType(UUID id, CategoryType type) {
        return repository.findByUserIdAndType(id, CategoryTypeRow.valueOf(type.name())).stream()
                .map(Installment::new)
                .toList();
    }

    @Override
    public boolean existsByAccount(UUID accountId) {
        return repository.countAllByAccountId(accountId) > 0;
    }

    @Override
    public Set<String> externalIdsBy(UUID userId, UUID accountId) {
        return new HashSet<>(repository.findExternalIds(userId, accountId));
    }

    @Override
    public Optional<Transaction> byId(UUID id) {
        logger.info("Find Transaction by id {}.", id);
        return repository.findById(id).map(RowToTransaction::convert);
    }
}
