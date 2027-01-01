package gd.software.financial_manager.infrastructure.persistence.relational;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
@Entity
@Table(name = "gd_monthly_closing", uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "month", "year"}))
public class MonthlyClosingRow extends AuditRow {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private UserRow user;

    @Column(name = "closing_month", nullable = false)
    private Integer month;

    @Column(name = "closing_year", nullable = false)
    private Integer year;

    @Column(nullable = false, length = 32000)
    private String payload;

    @Column(name = "closed_at", nullable = false)
    private Instant closedAt;
}
