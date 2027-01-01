package gd.software.financial_manager.infrastructure.persistence.repository;

import gd.software.financial_manager.infrastructure.persistence.relational.ImportRuleRow;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ImportRuleRepository extends JpaRepository<ImportRuleRow, UUID> {

    List<ImportRuleRow> findByUser_Id(UUID userId);
}
