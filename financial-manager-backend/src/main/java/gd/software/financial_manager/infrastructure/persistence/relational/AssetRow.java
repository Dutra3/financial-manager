package gd.software.financial_manager.infrastructure.persistence.relational;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.util.UUID;

@NoArgsConstructor
@AllArgsConstructor
@Builder
@Getter
@Setter
@ToString
@Entity
@Table(name = "gd_asset")
public class AssetRow extends AuditRow {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(length = 30)
    private String ticker;

    @Column(nullable = false, length = 100)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(name = "asset_type", length = 30, nullable = false)
    private AssetTypeRow assetType;

    @Column(length = 255)
    private String description;

    @Column(length = 30)
    private String type;

    @Column(length = 255)
    private String industrySegment;

    @Column(precision = 13, scale = 4)
    private BigDecimal price;

    @Column(precision = 13, scale = 4)
    private BigDecimal tagAlong;

    @Column(precision = 13, scale = 4)
    private BigDecimal peRatio;

    @Column(precision = 13, scale = 4)
    private BigDecimal dividendYield;

    @Column(precision = 13, scale = 4)
    private BigDecimal pbRatio;

    @Column(precision = 13, scale = 4)
    private BigDecimal lastDividend;

    @Column
    private Boolean isBesst;

    @Column
    private Boolean isNewMarket;
}
