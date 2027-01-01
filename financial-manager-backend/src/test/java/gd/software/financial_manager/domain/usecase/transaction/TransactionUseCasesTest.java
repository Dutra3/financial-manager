package gd.software.financial_manager.domain.usecase.transaction;

import gd.software.financial_manager.domain.model.Category;
import gd.software.financial_manager.domain.model.CategoryType;
import gd.software.financial_manager.domain.model.Transaction;
import gd.software.financial_manager.domain.usecase.collections.AllCategories;
import gd.software.financial_manager.domain.usecase.collections.AllTransactions;
import gd.software.financial_manager.domain.usecase.dashboard.MonthlyClosingArchive;
import jakarta.persistence.EntityNotFoundException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TransactionUseCasesTest {

    @Mock
    private AllTransactions allTransactions;

    @Mock
    private AllCategories allCategories;

    @Mock
    private MonthlyClosingArchive monthlyClosingArchive;

    @InjectMocks
    private CreateTransaction createTransaction;

    @InjectMocks
    private FetchTransaction fetchTransaction;

    @InjectMocks
    private DeleteTransaction deleteTransaction;

    @InjectMocks
    private UpdateTransaction updateTransaction;

    private static final UUID TRANSACTION_ID = UUID.randomUUID();
    private static final UUID USER_ID = UUID.randomUUID();
    private static final UUID CATEGORY_ID = UUID.randomUUID();

    @Test
    void createTransaction_should_save_when_category_exists() {
        Category category = new Category(CATEGORY_ID, "Food", CategoryType.DEBIT);
        Transaction input = new Transaction(null, "Lunch", "Restaurant",
                new BigDecimal("50.00"), LocalDate.of(2025, 1, 10), category);
        Transaction saved = new Transaction(TRANSACTION_ID, "Lunch", "Restaurant",
                new BigDecimal("50.00"), LocalDate.of(2025, 1, 10), category);
        when(allCategories.by(CATEGORY_ID)).thenReturn(Optional.of(category));
        when(allTransactions.save(input)).thenReturn(saved);

        Transaction result = createTransaction.use(input);

        assertThat(result).isEqualTo(saved);
        verify(allCategories).by(CATEGORY_ID);
        verify(allTransactions).save(input);
    }

    @Test
    void createTransaction_should_ignore_client_supplied_id() {
        UUID otherUsersTransactionId = UUID.randomUUID();
        Category category = new Category(CATEGORY_ID, "Food", CategoryType.DEBIT);
        Transaction input = new Transaction(otherUsersTransactionId, "Lunch", "Restaurant",
                new BigDecimal("50.00"), LocalDate.of(2025, 1, 10), category);
        when(allCategories.by(CATEGORY_ID)).thenReturn(Optional.of(category));
        when(allTransactions.save(any(Transaction.class))).thenAnswer(invocation -> invocation.getArgument(0));

        createTransaction.use(input);

        ArgumentCaptor<Transaction> captor = ArgumentCaptor.forClass(Transaction.class);
        verify(allTransactions).save(captor.capture());
        assertThat(captor.getValue().id())
                .as("create must never persist a client-supplied id, or it could overwrite another user's row")
                .isNull();
    }

    @Test
    void createTransaction_should_throw_when_category_not_found() {
        Category category = new Category(CATEGORY_ID, "Food", CategoryType.DEBIT);
        Transaction input = new Transaction(null, "Lunch", "Restaurant",
                new BigDecimal("50.00"), LocalDate.of(2025, 1, 10), category);
        when(allCategories.by(CATEGORY_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> createTransaction.use(input))
                .isInstanceOf(EntityNotFoundException.class)
                .hasMessageContaining("can not found category");
        verify(allTransactions, never()).save(any());
    }

    @Test
    void fetchTransaction_all_should_delegate_to_allTransactions_allBy() {
        Category category = new Category(CATEGORY_ID, "Food", CategoryType.DEBIT);
        List<Transaction> transactions = List.of(
                new Transaction(TRANSACTION_ID, "Lunch", "Restaurant",
                        new BigDecimal("50.00"), LocalDate.of(2025, 1, 10), category));
        when(allTransactions.allBy(USER_ID)).thenReturn(transactions);

        List<Transaction> result = fetchTransaction.all(USER_ID);

        assertThat(result).isEqualTo(transactions);
        verify(allTransactions).allBy(USER_ID);
    }

    @Test
    void deleteTransaction_should_delegate_to_allTransactions_remove() {
        deleteTransaction.remove(TRANSACTION_ID);

        verify(allTransactions).remove(TRANSACTION_ID);
    }

    @Test
    void updateTransaction_should_update_when_transaction_and_category_exist() {
        Category oldCategory = new Category(CATEGORY_ID, "Food", CategoryType.DEBIT);
        Category newCategory = new Category(UUID.randomUUID(), "Transport", CategoryType.DEBIT);
        Transaction existing = new Transaction(TRANSACTION_ID, "Lunch", "Restaurant",
                new BigDecimal("50.00"), LocalDate.of(2025, 1, 10), oldCategory);
        Transaction input = new Transaction(TRANSACTION_ID, "Taxi", "Uber ride",
                new BigDecimal("25.00"), LocalDate.of(2025, 1, 11), newCategory);
        Transaction updated = new Transaction(TRANSACTION_ID, "Taxi", "Uber ride",
                new BigDecimal("25.00"), LocalDate.of(2025, 1, 11), newCategory);
        when(allTransactions.byId(TRANSACTION_ID)).thenReturn(Optional.of(existing));
        when(allCategories.by(newCategory.id())).thenReturn(Optional.of(newCategory));
        when(allTransactions.save(any(Transaction.class))).thenReturn(updated);

        Transaction result = updateTransaction.use(input);

        assertThat(result).isEqualTo(updated);
        verify(allTransactions).byId(TRANSACTION_ID);
        verify(allCategories).by(newCategory.id());
        verify(allTransactions).save(existing);
    }

    @Test
    void updateTransaction_should_throw_when_transaction_not_found() {
        Category category = new Category(CATEGORY_ID, "Food", CategoryType.DEBIT);
        Transaction input = new Transaction(TRANSACTION_ID, "Lunch", "Restaurant",
                new BigDecimal("50.00"), LocalDate.of(2025, 1, 10), category);
        when(allTransactions.byId(TRANSACTION_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> updateTransaction.use(input))
                .isInstanceOf(EntityNotFoundException.class)
                .hasMessageContaining("Transaction not found");
        verify(allTransactions, never()).save(any());
    }

    @Test
    void updateTransaction_should_throw_when_category_not_found() {
        Category oldCategory = new Category(CATEGORY_ID, "Food", CategoryType.DEBIT);
        Category newCategory = new Category(UUID.randomUUID(), "Transport", CategoryType.DEBIT);
        Transaction existing = new Transaction(TRANSACTION_ID, "Lunch", "Restaurant",
                new BigDecimal("50.00"), LocalDate.of(2025, 1, 10), oldCategory);
        Transaction input = new Transaction(TRANSACTION_ID, "Taxi", "Uber ride",
                new BigDecimal("25.00"), LocalDate.of(2025, 1, 11), newCategory);
        when(allTransactions.byId(TRANSACTION_ID)).thenReturn(Optional.of(existing));
        when(allCategories.by(newCategory.id())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> updateTransaction.use(input))
                .isInstanceOf(EntityNotFoundException.class)
                .hasMessageContaining("Category not found");
        verify(allTransactions, never()).save(any());
    }

    @Test
    void deleteTransaction_should_throw_when_transaction_belongs_to_another_user() {
        UUID otherUserId = UUID.randomUUID();
        Category category = new Category(CATEGORY_ID, "Food", CategoryType.DEBIT);
        Transaction existing = new Transaction(TRANSACTION_ID, "Lunch", "Restaurant",
                new BigDecimal("50.00"), LocalDate.of(2025, 1, 10), category, otherUserId);
        when(allTransactions.byId(TRANSACTION_ID)).thenReturn(Optional.of(existing));

        org.springframework.security.core.context.SecurityContextHolder.getContext().setAuthentication(
                new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                        USER_ID.toString(), null, java.util.Collections.emptyList()));
        try {
            assertThatThrownBy(() -> deleteTransaction.remove(TRANSACTION_ID))
                    .isInstanceOf(org.springframework.security.access.AccessDeniedException.class);
            verify(allTransactions, never()).remove(any());
        } finally {
            org.springframework.security.core.context.SecurityContextHolder.clearContext();
        }
    }

    @Test
    void updateTransaction_should_throw_when_transaction_belongs_to_another_user() {
        UUID otherUserId = UUID.randomUUID();
        Category category = new Category(CATEGORY_ID, "Food", CategoryType.DEBIT);
        Transaction existing = new Transaction(TRANSACTION_ID, "Lunch", "Restaurant",
                new BigDecimal("50.00"), LocalDate.of(2025, 1, 10), category, otherUserId);
        Transaction input = new Transaction(TRANSACTION_ID, "Taxi", "Uber ride",
                new BigDecimal("25.00"), LocalDate.of(2025, 1, 11), category);
        when(allTransactions.byId(TRANSACTION_ID)).thenReturn(Optional.of(existing));

        org.springframework.security.core.context.SecurityContextHolder.getContext().setAuthentication(
                new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                        USER_ID.toString(), null, java.util.Collections.emptyList()));
        try {
            assertThatThrownBy(() -> updateTransaction.use(input))
                    .isInstanceOf(org.springframework.security.access.AccessDeniedException.class);
            verify(allTransactions, never()).save(any());
        } finally {
            org.springframework.security.core.context.SecurityContextHolder.clearContext();
        }
    }
}
