package gd.software.financial_manager.domain.usecase.transaction;

import gd.software.financial_manager.domain.usecase.collections.AllTransactions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DeleteRecurringSeriesTest {

    @Mock
    private AllTransactions allTransactions;

    @InjectMocks
    private DeleteRecurringSeries deleteRecurringSeries;

    private static final UUID USER_ID = UUID.randomUUID();
    private static final UUID GROUP_ID = UUID.randomUUID();

    @Test
    void should_delete_all_occurrences_when_no_from_date() {
        when(allTransactions.removeByRecurringGroup(GROUP_ID, USER_ID, null)).thenReturn(6);

        assertThat(deleteRecurringSeries.use(GROUP_ID, USER_ID, null)).isEqualTo(6);
        verify(allTransactions).removeByRecurringGroup(GROUP_ID, USER_ID, null);
    }

    @Test
    void should_delete_only_future_occurrences() {
        LocalDate from = LocalDate.of(2025, 3, 15);
        when(allTransactions.removeByRecurringGroup(GROUP_ID, USER_ID, from)).thenReturn(3);

        assertThat(deleteRecurringSeries.use(GROUP_ID, USER_ID, from)).isEqualTo(3);
        verify(allTransactions).removeByRecurringGroup(GROUP_ID, USER_ID, from);
    }
}
