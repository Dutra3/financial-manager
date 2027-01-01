package gd.software.financial_manager.domain.usecase.account;

public class AccountHasTransactionsException extends RuntimeException {

    public AccountHasTransactionsException() {
        super("Cannot delete a bank account that has transactions.");
    }
}
