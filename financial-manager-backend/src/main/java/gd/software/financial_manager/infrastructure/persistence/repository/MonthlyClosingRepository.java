package gd.software.financial_manager.infrastructure.persistence.repository;

import gd.software.financial_manager.infrastructure.persistence.relational.MonthlyClosingRow;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MonthlyClosingRepository extends JpaRepository<MonthlyClosingRow, UUID> {

    List<MonthlyClosingRow> findByUser_IdOrderByYearDescMonthDesc(UUID userId);

    Optional<MonthlyClosingRow> findByUser_IdAndMonthAndYear(UUID userId, Integer month, Integer year);

    boolean existsByUser_IdAndMonthAndYear(UUID userId, Integer month, Integer year);
}
