package gd.software.financial_manager.infrastructure.dtos;

import gd.software.financial_manager.domain.model.ArchivedClosing;
import gd.software.financial_manager.domain.usecase.dashboard.MonthlyClosing;

import java.time.Instant;
import java.util.UUID;

public record ArchivedClosingDTO(UUID id, int month, int year, Instant closedAt, MonthlyClosing.Summary summary) {

    public static ArchivedClosingDTO of(ArchivedClosing closing, MonthlyClosing.Summary summary) {
        return new ArchivedClosingDTO(closing.id(), closing.month(), closing.year(), closing.closedAt(), summary);
    }
}
