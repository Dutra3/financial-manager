package gd.software.financial_manager.domain.model;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class PortfolioPositionTest {

    private Asset asset(String price) {
        return new Asset(UUID.randomUUID(), "TICK", "Name", AssetType.STOCK, null, null, null,
                price == null ? null : new BigDecimal(price),
                null, null, null, null, null, null, null);
    }

    private PortfolioPosition position(String price, String qty, String avgPrice, String dividends) {
        return new PortfolioPosition(asset(price), new BigDecimal(qty), new BigDecimal(avgPrice),
                BigDecimal.ZERO, new BigDecimal(dividends));
    }

    @Test
    void should_compute_current_value_from_market_price() {
        assertThat(position("40.00", "10", "30.00", "0").currentValue())
                .isEqualByComparingTo("400.00");
    }

    @Test
    void should_return_zero_current_value_when_price_is_null() {
        assertThat(position(null, "10", "30.00", "0").currentValue())
                .isEqualByComparingTo("0");
    }

    @Test
    void should_compute_profit_loss_including_dividends() {
        // value 500 - cost (10*30=300) + dividends 25 = 225
        assertThat(position("50.00", "10", "30.00", "25").profitLoss())
                .isEqualByComparingTo("225.00");
    }

    @Test
    void should_return_zero_percent_when_cost_is_zero() {
        assertThat(position("50.00", "0", "30.00", "0").profitLossPercent())
                .isEqualByComparingTo("0");
    }

    @Test
    void should_compute_profit_loss_percent() {
        // profit 100 on cost 300 -> 33.3300%
        assertThat(position("40.00", "10", "30.00", "0").profitLossPercent())
                .isEqualByComparingTo("33.3300");
    }

    @Test
    void should_return_negative_percent_on_loss() {
        // value 200 - cost 300 = -100 -> -33.3300%
        assertThat(position("20.00", "10", "30.00", "0").profitLossPercent())
                .isEqualByComparingTo("-33.3300");
    }
}
