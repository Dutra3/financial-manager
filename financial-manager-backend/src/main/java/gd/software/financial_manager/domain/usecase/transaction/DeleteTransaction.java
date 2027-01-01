package gd.software.financial_manager.domain.usecase.transaction;

import gd.software.financial_manager.domain.usecase.collections.AllTransactions;
import gd.software.financial_manager.domain.usecase.dashboard.MonthlyClosingArchive;
import gd.software.financial_manager.infrastructure.utils.SecurityUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
public class DeleteTransaction {

    private static final Logger logger = LoggerFactory.getLogger(DeleteTransaction.class);

    private final AllTransactions allTransactions;
    private final MonthlyClosingArchive monthlyClosingArchive;

    public DeleteTransaction(AllTransactions allTransactions, MonthlyClosingArchive monthlyClosingArchive) {
        this.allTransactions = allTransactions;
        this.monthlyClosingArchive = monthlyClosingArchive;
    }

    public void remove(UUID id) {
        logger.info("Delete transaction with id {}", id);
        allTransactions.byId(id).ifPresent(transaction -> {
            SecurityUtils.requireOwner(transaction.userId());
            monthlyClosingArchive.assertNotClosed(transaction.userId(), transaction.paymentDate());
        });
        allTransactions.remove(id);
    }
}
