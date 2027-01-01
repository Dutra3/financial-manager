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
@Table(name = "gd_transaction")
@SQLRestriction("deleted_at IS NULL")
public class TransactionRow extends AuditRow {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(length = 255)
    private String description;

    @Column(precision = 13, scale = 4, nullable = false)
    private BigDecimal amount;

    @Column(nullable = false)
    private LocalDate paymentDate;

    @ManyToOne
    @JoinColumn(name = "category_id", nullable = false)
    private CategoryRow category;

    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private UserRow user;

    @ManyToOne
    @JoinColumn(name = "account_id")
    private AccountRow account;

    @Column(name = "recurring_group_id")
    private UUID recurringGroupId;

    @Column(name = "external_id", length = 100)
    private String externalId;
}
