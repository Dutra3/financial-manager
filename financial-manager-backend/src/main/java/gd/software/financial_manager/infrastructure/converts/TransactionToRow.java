package gd.software.financial_manager.infrastructure.converts;

import gd.software.financial_manager.domain.model.Transaction;
import gd.software.financial_manager.infrastructure.persistence.relational.TransactionRow;
import gd.software.financial_manager.infrastructure.persistence.relational.AccountRow;
import gd.software.financial_manager.infrastructure.persistence.relational.UserRow;

public class TransactionToRow {

    public static TransactionRow convert(Transaction transaction) {
        TransactionRow.TransactionRowBuilder builder = TransactionRow.builder()
                .id(transaction.id())
                .name(transaction.name())
                .description(transaction.description())
                .amount(transaction.amount())
                .paymentDate(transaction.paymentDate())
                .category(CategoryToRow.convert(transaction.category()));

        if (transaction.userId() != null) {
            builder.user(UserRow.builder().id(transaction.userId()).build());
        }

        if (transaction.accountId() != null) {
            builder.account(AccountRow.builder().id(transaction.accountId()).build());
        }

        if (transaction.recurringGroupId() != null) {
            builder.recurringGroupId(transaction.recurringGroupId());
        }

        builder.externalId(transaction.externalId());

        return builder.build();
    }
}
