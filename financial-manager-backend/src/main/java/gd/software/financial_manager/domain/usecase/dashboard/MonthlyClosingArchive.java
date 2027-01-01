package gd.software.financial_manager.domain.usecase.dashboard;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import gd.software.financial_manager.domain.model.ArchivedClosing;
import gd.software.financial_manager.domain.usecase.collections.AllMonthlyClosings;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.UUID;

@Service
public class MonthlyClosingArchive {

    private static final Logger logger = LoggerFactory.getLogger(MonthlyClosingArchive.class);

    private final AllMonthlyClosings allMonthlyClosings;
    private final MonthlyClosing monthlyClosing;
    private final ObjectMapper objectMapper;

    public MonthlyClosingArchive(AllMonthlyClosings allMonthlyClosings, MonthlyClosing monthlyClosing,
                                 ObjectMapper objectMapper) {
        this.allMonthlyClosings = allMonthlyClosings;
        this.monthlyClosing = monthlyClosing;
        this.objectMapper = objectMapper;
    }

    public ArchivedClosing close(UUID userId, int month, int year) {
        validate(month);
        MonthlyClosing.Summary summary = monthlyClosing.forUserAndMonth(userId, month, year);
        String payload;
        try {
            payload = objectMapper.writeValueAsString(summary);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Could not serialize the monthly closing.", e);
        }

        ArchivedClosing saved = allMonthlyClosings.save(
                new ArchivedClosing(null, userId, month, year, Instant.now(), payload));
        logger.info("Closed month {}/{} for user {}.", month, year, userId);
        return saved;
    }

    public List<ArchivedClosing> list(UUID userId) {
        return allMonthlyClosings.byUserId(userId);
    }

    public ArchivedClosing fetch(UUID userId, int month, int year) {
        return allMonthlyClosings.byUserAndMonth(userId, month, year)
                .orElseThrow(() -> new EntityNotFoundException(
                        String.format("Month %02d/%d is not closed for this user.", month, year)));
    }

    public MonthlyClosing.Summary summaryOf(ArchivedClosing closing) {
        try {
            return objectMapper.readValue(closing.payload(), MonthlyClosing.Summary.class);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Could not read the archived monthly closing.", e);
        }
    }

    public void reopen(UUID userId, int month, int year) {
        allMonthlyClosings.byUserAndMonth(userId, month, year)
                .orElseThrow(() -> new EntityNotFoundException(
                        String.format("Month %02d/%d is not closed for this user.", month, year)));
        allMonthlyClosings.remove(userId, month, year);
        logger.info("Reopened month {}/{} for user {}.", month, year, userId);
    }

    public boolean isClosed(UUID userId, YearMonth month) {
        return userId != null && allMonthlyClosings.existsFor(userId, month.getMonthValue(), month.getYear());
    }

    public void assertNotClosed(UUID userId, LocalDate date) {
        if (date != null && isClosed(userId, YearMonth.from(date))) {
            YearMonth ym = YearMonth.from(date);
            throw new MonthClosedException(ym.getMonthValue(), ym.getYear());
        }
    }

    private void validate(int month) {
        if (month < 1 || month > 12) {
            throw new IllegalArgumentException("Month must be between 1 and 12.");
        }
    }
}
