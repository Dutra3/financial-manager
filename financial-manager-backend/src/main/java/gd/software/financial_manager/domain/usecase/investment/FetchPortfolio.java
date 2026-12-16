package gd.software.financial_manager.domain.usecase.investment;

import gd.software.financial_manager.domain.model.AssetTransaction;
import gd.software.financial_manager.domain.model.AssetTransactionType;
import gd.software.financial_manager.domain.model.PortfolioPosition;
import gd.software.financial_manager.domain.usecase.collections.AllAssetTransactions;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class FetchPortfolio {

    private static final Logger logger = LoggerFactory.getLogger(FetchPortfolio.class);

    private final AllAssetTransactions allAssetTransactions;

    public FetchPortfolio(AllAssetTransactions allAssetTransactions) {
        this.allAssetTransactions = allAssetTransactions;
    }

    public List<PortfolioPosition> byUser(UUID userId) {
        logger.info("Building portfolio for user {}.", userId);
        List<AssetTransaction> transactions = allAssetTransactions.allBy(userId);

        return transactions.stream()
                .collect(Collectors.groupingBy(t -> t.asset().id()))
                .values().stream()
                .map(this::toPosition)
                .filter(p -> p.quantity().signum() > 0)
                .toList();
    }

    public Map<String, BigDecimal> allocationByType(UUID userId) {
        List<PortfolioPosition> positions = byUser(userId);
        Map<String, BigDecimal> byType = new LinkedHashMap<>();
        for (PortfolioPosition p : positions) {
            byType.merge(p.asset().assetType().name(), p.currentValue(), BigDecimal::add);
        }
        return byType;
    }

    private PortfolioPosition toPosition(List<AssetTransaction> group) {
        // Weighted-average cost basis of the currently open lot only: BUY
        // grows both quantity and cost basis; SELL removes the proportional
        // share of the cost basis at the average price *at that moment*,
        // not at the sale price. This way a full sell resets the position
        // to zero cost, so a later re-buy opens a fresh average instead of
        // blending with a lot that was already closed out.
        BigDecimal quantity = BigDecimal.ZERO;
        BigDecimal costBasis = BigDecimal.ZERO;
        BigDecimal dividends = BigDecimal.ZERO;
        BigDecimal realizedPnL = BigDecimal.ZERO;

        List<AssetTransaction> sorted = group.stream()
                .sorted((a, b) -> {
                    if (a.transactionDate() == null || b.transactionDate() == null) {
                        return 0;
                    }
                    return a.transactionDate().compareTo(b.transactionDate());
                })
                .toList();

        for (AssetTransaction t : sorted) {
            BigDecimal qty = t.quantity() != null ? t.quantity() : BigDecimal.ZERO;
            BigDecimal price = t.price() != null ? t.price() : BigDecimal.ZERO;
            if (t.type() == AssetTransactionType.BUY) {
                quantity = quantity.add(qty);
                costBasis = costBasis.add(qty.multiply(price));
            } else if (t.type() == AssetTransactionType.SELL) {
                BigDecimal avgBeforeSale = quantity.signum() > 0
                        ? costBasis.divide(quantity, 4, RoundingMode.HALF_UP)
                        : BigDecimal.ZERO;
                BigDecimal costRemoved = qty.multiply(avgBeforeSale);

                realizedPnL = realizedPnL.add(qty.multiply(price.subtract(avgBeforeSale)));
                quantity = quantity.subtract(qty);
                costBasis = costBasis.subtract(costRemoved);

                if (quantity.signum() <= 0) {
                    // Fully closed out: don't let rounding leave a residual
                    // cost basis dangling on a zero (or negative) quantity.
                    quantity = BigDecimal.ZERO;
                    costBasis = BigDecimal.ZERO;
                }
            } else if (t.type() == AssetTransactionType.DIVIDEND) {
                dividends = dividends.add(qty.multiply(price));
            }
        }

        BigDecimal averagePrice = quantity.signum() > 0
                ? costBasis.divide(quantity, 4, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        return new PortfolioPosition(group.get(0).asset(), quantity, averagePrice, costBasis,
                dividends, realizedPnL);
    }
}
