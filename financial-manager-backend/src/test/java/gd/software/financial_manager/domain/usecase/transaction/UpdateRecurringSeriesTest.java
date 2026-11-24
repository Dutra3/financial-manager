package gd.software.financial_manager.domain.usecase.transaction;

import gd.software.financial_manager.domain.model.Category;
import gd.software.financial_manager.domain.model.CategoryType;
import gd.software.financial_manager.domain.model.Transaction;
import gd.software.financial_manager.domain.usecase.collections.AllCategories;
import gd.software.financial_manager.domain.usecase.collections.AllTransactions;
import jakarta.persistence.EntityNotFoundException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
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
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UpdateRecurringSeriesTest {

    @Mock
    private AllTransactions allTransactions;

    @Mock
    private AllCategories allCategories;

    @InjectMocks
    private UpdateRecurringSeries updateRecurringSeries;

    private static final UUID USER_ID = UUID.randomUUID();
    private static final UUID GROUP_ID = UUID.randomUUID();
    private static final UUID CATEGORY_ID = UUID.randomUUID();
    private static final UUID NEW_CATEGORY_ID = UUID.randomUUID();
    private static final UUID ACCOUNT_ID = UUID.randomUUID();

    private Category category(UUID id) {
        return new Category(id, "Subscription", CategoryType.DEBIT);
    }

    private Transaction occurrence(LocalDate date) {
        return new Transaction(UUID.randomUUID(), "Netflix", "Streaming", new BigDecimal("39.90"),
                date, category(CATEGORY_ID), USER_ID, null, GROUP_ID);
    }

    @Test
    void should_update_all_occurrences_when_no_from_date() {
        List<Transaction> occurrences = List.of(
                occurrence(LocalDate.of(2025, 1, 15)),
                occurrence(LocalDate.of(2025, 2, 15)));
        when(allTransactions.byRecurringGroup(GROUP_ID, USER_ID)).thenReturn(occurrences);
        when(allCategories.by(NEW_CATEGORY_ID)).thenReturn(Optional.of(category(NEW_CATEGORY_ID)));
        when(allTransactions.save(any(Transaction.class))).thenAnswer(inv -> inv.getArgument(0));

        int updated = updateRecurringSeries.use(GROUP_ID, USER_ID, "Netflix Premium", "Streaming HD",
                new BigDecimal("55.00"), NEW_CATEGORY_ID, ACCOUNT_ID, null);

        assertThat(updated).isEqualTo(2);
        for (Transaction t : occurrences) {
            assertThat(t.name()).isEqualTo("Netflix Premium");
            assertThat(t.description()).isEqualTo("Streaming HD");
            assertThat(t.amount()).isEqualByComparingTo("55.00");
            assertThat(t.category().id()).isEqualTo(NEW_CATEGORY_ID);
            assertThat(t.accountId()).isEqualTo(ACCOUNT_ID);
            assertThat(t.recurringGroupId()).isEqualTo(GROUP_ID);
        }
        verify(allTransactions, times(2)).save(any());
    }

    @Test
    void should_update_only_occurrences_on_or_after_from_date() {
        List<Transaction> occurrences = List.of(
                occurrence(LocalDate.of(2025, 1, 15)),
                occurrence(LocalDate.of(2025, 2, 15)),
                occurrence(LocalDate.of(2025, 3, 15)));
        when(allTransactions.byRecurringGroup(GROUP_ID, USER_ID)).thenReturn(occurrences);
        when(allCategories.by(NEW_CATEGORY_ID)).thenReturn(Optional.of(category(NEW_CATEGORY_ID)));
        when(allTransactions.save(any(Transaction.class))).thenAnswer(inv -> inv.getArgument(0));

        int updated = updateRecurringSeries.use(GROUP_ID, USER_ID, "Netflix", null,
                new BigDecimal("55.00"), NEW_CATEGORY_ID, null, LocalDate.of(2025, 2, 15));

        assertThat(updated).isEqualTo(2);
        assertThat(occurrences.get(0).amount()).isEqualByComparingTo("39.90");
        assertThat(occurrences.get(1).amount()).isEqualByComparingTo("55.00");
        assertThat(occurrences.get(2).amount()).isEqualByComparingTo("55.00");
    }

    @Test
    void should_throw_when_category_not_found() {
        when(allCategories.by(NEW_CATEGORY_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> updateRecurringSeries.use(GROUP_ID, USER_ID, "X", null,
                new BigDecimal("10"), NEW_CATEGORY_ID, null, null))
                .isInstanceOf(EntityNotFoundException.class);
        verifyNoInteractions(allTransactions);
    }
}
