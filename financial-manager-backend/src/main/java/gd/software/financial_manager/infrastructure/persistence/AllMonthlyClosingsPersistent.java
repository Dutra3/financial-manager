package gd.software.financial_manager.infrastructure.persistence;

import gd.software.financial_manager.domain.model.ArchivedClosing;
import gd.software.financial_manager.domain.usecase.collections.AllMonthlyClosings;
import gd.software.financial_manager.infrastructure.persistence.relational.MonthlyClosingRow;
import gd.software.financial_manager.infrastructure.persistence.repository.MonthlyClosingRepository;
import gd.software.financial_manager.infrastructure.persistence.repository.UserRepository;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Component
public class AllMonthlyClosingsPersistent implements AllMonthlyClosings {

    private final MonthlyClosingRepository repository;
    private final UserRepository userRepository;

    public AllMonthlyClosingsPersistent(MonthlyClosingRepository repository, UserRepository userRepository) {
        this.repository = repository;
        this.userRepository = userRepository;
    }

    @Override
    public ArchivedClosing save(ArchivedClosing closing) {
        MonthlyClosingRow row = repository
                .findByUser_IdAndMonthAndYear(closing.userId(), closing.month(), closing.year())
                .orElseGet(MonthlyClosingRow::new);
        if (row.getId() == null) {
            row.setId(UUID.randomUUID());
            row.setUser(userRepository.getReferenceById(closing.userId()));
            row.setMonth(closing.month());
            row.setYear(closing.year());
        }
        row.setPayload(closing.payload());
        row.setClosedAt(closing.closedAt());
        MonthlyClosingRow saved = repository.save(row);
        return toDomain(saved);
    }

    @Override
    public List<ArchivedClosing> byUserId(UUID userId) {
        return repository.findByUser_IdOrderByYearDescMonthDesc(userId).stream().map(this::toDomain).toList();
    }

    @Override
    public Optional<ArchivedClosing> byUserAndMonth(UUID userId, int month, int year) {
        return repository.findByUser_IdAndMonthAndYear(userId, month, year).map(this::toDomain);
    }

    @Override
    public boolean existsFor(UUID userId, int month, int year) {
        return repository.existsByUser_IdAndMonthAndYear(userId, month, year);
    }

    @Override
    public void remove(UUID userId, int month, int year) {
        repository.findByUser_IdAndMonthAndYear(userId, month, year).ifPresent(repository::delete);
    }

    private ArchivedClosing toDomain(MonthlyClosingRow row) {
        return new ArchivedClosing(row.getId(), row.getUser().getId(), row.getMonth(), row.getYear(),
                row.getClosedAt(), row.getPayload());
    }
}
