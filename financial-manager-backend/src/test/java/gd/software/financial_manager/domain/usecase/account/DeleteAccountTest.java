package gd.software.financial_manager.domain.usecase.account;

import gd.software.financial_manager.domain.model.Account;
import gd.software.financial_manager.domain.model.AccountType;
import gd.software.financial_manager.domain.usecase.collections.AllAccounts;
import gd.software.financial_manager.domain.usecase.collections.AllTransactions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DeleteAccountTest {

    @Mock
    private AllAccounts allAccounts;

    @Mock
    private AllTransactions allTransactions;

    @InjectMocks
    private DeleteAccount deleteAccount;

    private static final UUID ACCOUNT_ID = UUID.randomUUID();

    @Test
    void should_remove_account_without_transactions() {
        when(allAccounts.byId(ACCOUNT_ID)).thenReturn(Optional.of(
                new Account(ACCOUNT_ID, "Nubank", AccountType.CHECKING, BigDecimal.ZERO, null)));
        when(allTransactions.existsByAccount(ACCOUNT_ID)).thenReturn(false);

        deleteAccount.use(ACCOUNT_ID);

        verify(allAccounts).remove(ACCOUNT_ID);
    }

    @Test
    void should_refuse_to_remove_account_that_has_transactions() {
        when(allAccounts.byId(ACCOUNT_ID)).thenReturn(Optional.of(
                new Account(ACCOUNT_ID, "Nubank", AccountType.CHECKING, BigDecimal.ZERO, null)));
        when(allTransactions.existsByAccount(ACCOUNT_ID)).thenReturn(true);

        assertThatThrownBy(() -> deleteAccount.use(ACCOUNT_ID))
                .isInstanceOf(AccountHasTransactionsException.class)
                .hasMessage("Cannot delete a bank account that has transactions.");
        verify(allAccounts, never()).remove(ACCOUNT_ID);
    }
}
