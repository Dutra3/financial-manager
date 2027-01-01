package gd.software.financial_manager.infrastructure.converts;

import gd.software.financial_manager.domain.model.Transaction;
import gd.software.financial_manager.infrastructure.persistence.relational.TransactionRow;

public class RowToTransaction {

    public static Transaction convert(TransactionRow row) {
        Transaction transaction = new Transaction(row.getId(), row.getName(), row.getDescription(), row.getAmount(),
                row.getPaymentDate(), RowToCategory.convert(row.getCategory()),
                row.getUser() != null ? row.getUser().getId() : null,
                row.getAccount() != null ? row.getAccount().getId() : null,
                row.getRecurringGroupId());
        transaction.setExternalId(row.getExternalId());
        return transaction;
    }
}
