package gd.software.financial_manager.domain.usecase.transaction;

import gd.software.financial_manager.domain.model.Account;
import gd.software.financial_manager.domain.model.AccountType;
import gd.software.financial_manager.domain.model.Category;
import gd.software.financial_manager.domain.model.CategoryType;
import gd.software.financial_manager.domain.model.Transaction;
import gd.software.financial_manager.domain.usecase.collections.AllAccounts;
import gd.software.financial_manager.domain.usecase.collections.AllCategories;
import gd.software.financial_manager.domain.usecase.collections.AllTransactions;
import gd.software.financial_manager.domain.usecase.dashboard.MonthlyClosingArchive;
import jakarta.persistence.EntityNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ImportTransactionsTest {

    @Mock
    private AllTransactions allTransactions;

    @Mock
    private AllCategories allCategories;

    @Mock
    private AllAccounts allAccounts;

    @Mock
    private MonthlyClosingArchive monthlyClosingArchive;

    @InjectMocks
    private ImportTransactions importTransactions;

    private static final UUID USER_ID = UUID.randomUUID();
    private static final Category FOOD = new Category(UUID.randomUUID(), "Food", CategoryType.DEBIT);
    private static final LocalDate DAY = LocalDate.of(2026, 11, 10);

    private static final UUID ACCOUNT_ID = UUID.randomUUID();

    private ImportTransactions.Row row(String name, String amount) {
        return row(name, amount, null);
    }

    private ImportTransactions.Row row(String name, String amount, String externalId) {
        return new ImportTransactions.Row(name, "", new BigDecimal(amount), DAY, FOOD.id(), externalId);
    }

    @BeforeEach
    void account() {
        lenient().when(allAccounts.byId(ACCOUNT_ID))
                .thenReturn(Optional.of(new Account(ACCOUNT_ID, "Checking", AccountType.CHECKING, BigDecimal.ZERO, USER_ID)));
    }

    @Test
    void should_import_new_rows_including_identical_rows_within_the_file() {
        when(allCategories.by(FOOD.id())).thenReturn(Optional.of(FOOD));
        when(allTransactions.allBy(USER_ID)).thenReturn(List.of());

        ImportTransactions.Result result = importTransactions.use(USER_ID, ACCOUNT_ID,
                List.of(row("Coffee", "5.00"), row("Coffee", "5.00")));

        assertThat(result.imported()).isEqualTo(2);
        assertThat(result.skipped()).isZero();
        verify(allTransactions, times(2)).save(any(Transaction.class));
    }

    @Test
    void should_skip_rows_already_present_so_reimporting_is_a_no_op() {
        when(allCategories.by(FOOD.id())).thenReturn(Optional.of(FOOD));
        when(allTransactions.allBy(USER_ID)).thenReturn(List.of(
                new Transaction(UUID.randomUUID(), " coffee ", "", new BigDecimal("5.0"), DAY, FOOD, USER_ID)));

        ImportTransactions.Result result = importTransactions.use(USER_ID, ACCOUNT_ID,
                List.of(row("Coffee", "5.00"), row("Coffee", "5.00")));

        assertThat(result.imported()).isEqualTo(1);
        assertThat(result.skipped()).isEqualTo(1);
    }

    @Test
    void should_reject_non_positive_amounts_before_saving_anything_after_it() {
        when(allCategories.by(FOOD.id())).thenReturn(Optional.of(FOOD));
        when(allTransactions.allBy(USER_ID)).thenReturn(List.of());

        assertThatThrownBy(() -> importTransactions.use(USER_ID, ACCOUNT_ID, List.of(row("Bad", "-1.00"))))
                .isInstanceOf(IllegalArgumentException.class);
        verify(allTransactions, never()).save(any());
    }

    @Test
    void should_fail_when_category_does_not_exist() {
        when(allCategories.by(FOOD.id())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> importTransactions.use(USER_ID, ACCOUNT_ID, List.of(row("Coffee", "5.00"))))
                .isInstanceOf(EntityNotFoundException.class);
    }

    @Test
    void should_skip_rows_whose_fitid_is_already_stored_even_when_other_fields_differ() {
        when(allCategories.by(FOOD.id())).thenReturn(Optional.of(FOOD));
        when(allTransactions.allBy(USER_ID)).thenReturn(List.of());
        when(allTransactions.externalIdsBy(USER_ID, ACCOUNT_ID)).thenReturn(new HashSet<>(Set.of("fit-1")));

        ImportTransactions.Result result = importTransactions.use(USER_ID, ACCOUNT_ID,
                List.of(row("Renamed by bank", "9.99", "fit-1"), row("Coffee", "5.00", "fit-2")));

        assertThat(result.imported()).isEqualTo(1);
        assertThat(result.skipped()).isEqualTo(1);
    }

    @Test
    void should_keep_same_day_same_amount_purchases_when_fitids_differ_and_skip_repeated_fitid_in_file() {
        when(allCategories.by(FOOD.id())).thenReturn(Optional.of(FOOD));
        when(allTransactions.allBy(USER_ID)).thenReturn(List.of());
        when(allTransactions.externalIdsBy(USER_ID, ACCOUNT_ID)).thenReturn(new HashSet<>());

        ImportTransactions.Result result = importTransactions.use(USER_ID, ACCOUNT_ID,
                List.of(row("Coffee", "5.00", "a"), row("Coffee", "5.00", "b"), row("Coffee", "5.00", "a")));

        assertThat(result.imported()).isEqualTo(2);
        assertThat(result.skipped()).isEqualTo(1);
    }

    @Test
    void should_require_an_account() {
        assertThatThrownBy(() -> importTransactions.use(USER_ID, null, List.of(row("Coffee", "5.00", "a"))))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
