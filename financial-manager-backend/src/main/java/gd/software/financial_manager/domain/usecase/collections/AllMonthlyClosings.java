package gd.software.financial_manager.domain.usecase.collections;

import gd.software.financial_manager.domain.model.ArchivedClosing;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AllMonthlyClosings {

    ArchivedClosing save(ArchivedClosing closing);

    List<ArchivedClosing> byUserId(UUID userId);

    Optional<ArchivedClosing> byUserAndMonth(UUID userId, int month, int year);

    boolean existsFor(UUID userId, int month, int year);

    void remove(UUID userId, int month, int year);
}
