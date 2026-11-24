package gd.software.financial_manager.infrastructure.persistence.relational;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.SQLRestriction;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@NoArgsConstructor
@AllArgsConstructor
@Builder
@Getter
@Setter
@ToString
@Entity
@Table(name = "gd_goal")
@SQLRestriction("deleted_at IS NULL")
public class GoalRow extends AuditRow {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(length = 255)
    private String description;

    @Column
    private LocalDate targetDate;

    @Column(precision = 13, scale = 4, nullable = false)
    private BigDecimal targetAmount;

    @Column(precision = 13, scale = 4, nullable = false)
    private BigDecimal savedAmount;

    @Column(nullable = false)
    private Boolean isAchieved;

    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private UserRow user;
}
