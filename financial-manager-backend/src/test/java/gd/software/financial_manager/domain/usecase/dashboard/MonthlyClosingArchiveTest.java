package gd.software.financial_manager.domain.usecase.dashboard;

import com.fasterxml.jackson.databind.ObjectMapper;
import gd.software.financial_manager.domain.model.ArchivedClosing;
import gd.software.financial_manager.domain.usecase.collections.AllMonthlyClosings;
import jakarta.persistence.EntityNotFoundException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MonthlyClosingArchiveTest {

    @Mock private AllMonthlyClosings allMonthlyClosings;
    @Mock private MonthlyClosing monthlyClosing;
    @Spy private ObjectMapper objectMapper = new ObjectMapper();

    @InjectMocks private MonthlyClosingArchive archive;

    private static final UUID USER_ID = UUID.randomUUID();

    private MonthlyClosing.Summary summary() {
        return new MonthlyClosing.Summary(11, 2026, new BigDecimal("5000"), new BigDecimal("2000"),
                new BigDecimal("3000"), new BigDecimal("60.0"), new BigDecimal("4000"), new BigDecimal("1800"),
                12, List.of(new MonthlyClosing.CategorySpending("Food", new BigDecimal("800"), new BigDecimal("40.0"))),
                2, 1, 0);
    }

    @Test
    void close_should_snapshot_the_computed_summary_as_json() throws Exception {
        when(monthlyClosing.forUserAndMonth(USER_ID, 11, 2026)).thenReturn(summary());
        when(allMonthlyClosings.save(any())).thenAnswer(inv -> inv.getArgument(0));

        ArchivedClosing saved = archive.close(USER_ID, 11, 2026);

        assertThat(saved.userId()).isEqualTo(USER_ID);
        assertThat(saved.month()).isEqualTo(11);
        assertThat(saved.year()).isEqualTo(2026);
        assertThat(saved.closedAt()).isNotNull();
        MonthlyClosing.Summary roundTrip = new ObjectMapper().readValue(saved.payload(), MonthlyClosing.Summary.class);
        assertThat(roundTrip.income()).isEqualByComparingTo("5000");
        assertThat(roundTrip.topExpenses()).hasSize(1);
        assertThat(archive.summaryOf(saved).expenses()).isEqualByComparingTo("2000");
    }

    @Test
    void close_should_reject_an_invalid_month() {
        assertThatThrownBy(() -> archive.close(USER_ID, 13, 2026)).isInstanceOf(IllegalArgumentException.class);
        verify(allMonthlyClosings, never()).save(any());
    }

    @Test
    void fetch_should_throw_when_the_month_is_not_archived() {
        when(allMonthlyClosings.byUserAndMonth(USER_ID, 11, 2026)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> archive.fetch(USER_ID, 11, 2026)).isInstanceOf(EntityNotFoundException.class);
    }

    @Test
    void reopen_should_remove_the_archive() {
        ArchivedClosing closing = new ArchivedClosing(UUID.randomUUID(), USER_ID, 11, 2026, Instant.now(), "{}");
        when(allMonthlyClosings.byUserAndMonth(USER_ID, 11, 2026)).thenReturn(Optional.of(closing));

        archive.reopen(USER_ID, 11, 2026);

        verify(allMonthlyClosings).remove(USER_ID, 11, 2026);
    }

    @Test
    void isClosed_should_only_match_the_exact_month_and_user() {
        when(allMonthlyClosings.existsFor(eq(USER_ID), eq(11), eq(2026))).thenReturn(true);

        assertThat(archive.isClosed(USER_ID, YearMonth.of(2026, 11))).isTrue();
        assertThat(archive.isClosed(USER_ID, YearMonth.of(2026, 12))).isFalse();
        assertThat(archive.isClosed(null, YearMonth.of(2026, 11))).isFalse();
    }

    @Test
    void assertNotClosed_should_block_dates_inside_a_closed_month() {
        when(allMonthlyClosings.existsFor(USER_ID, 11, 2026)).thenReturn(true);

        assertThatThrownBy(() -> archive.assertNotClosed(USER_ID, LocalDate.of(2026, 11, 30)))
                .isInstanceOf(MonthClosedException.class)
                .hasMessageContaining("11/2026");
        archive.assertNotClosed(USER_ID, LocalDate.of(2026, 12, 1));
        archive.assertNotClosed(null, LocalDate.of(2026, 11, 15));
        archive.assertNotClosed(USER_ID, null);
    }
}
