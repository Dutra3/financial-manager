package gd.software.financial_manager.infrastructure.services;

import gd.software.financial_manager.infrastructure.persistence.relational.AssetRow;
import gd.software.financial_manager.infrastructure.persistence.repository.AssetRepository;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class MarketPriceService {

    private static final Logger logger = LoggerFactory.getLogger(MarketPriceService.class);
    private static final String BRAPI_URL = "https://brapi.dev/api/quote/";

    private final AssetRepository assetRepository;
    private final RestClient restClient;
    private final String token;

    @Autowired
    public MarketPriceService(AssetRepository assetRepository,
                              @Value("${market.brapi-token:}") String token) {
        this(assetRepository, token, defaultRestClient());
    }

    MarketPriceService(AssetRepository assetRepository, String token, RestClient restClient) {
        this.assetRepository = assetRepository;
        this.restClient = restClient;
        this.token = token;
    }

    private static RestClient defaultRestClient() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(10));
        return RestClient.builder().requestFactory(factory).build();
    }

    // ShedLock cannot wrap methods returning a primitive, so the scheduled entry
    // point is void and delegates to refreshPrices(), which the API also calls.
    @Scheduled(initialDelayString = "${market.refresh-initial-delay-ms:60000}",
            fixedDelayString = "${market.refresh-interval-ms:1800000}")
    @SchedulerLock(name = "marketPriceRefresh", lockAtLeastFor = "PT1M", lockAtMostFor = "PT10M")
    public void scheduledRefresh() {
        refreshPrices();
    }

    public int refreshPrices() {
        List<AssetRow> assets = assetRepository.findAll().stream()
                .filter(a -> a.getTicker() != null && !a.getTicker().isBlank())
                .toList();
        if (assets.isEmpty()) {
            return 0;
        }

        Map<String, AssetRow> byTicker = assets.stream()
                .collect(Collectors.toMap(AssetRow::getTicker, a -> a, (a, b) -> a));

        String url = BRAPI_URL + String.join(",", byTicker.keySet())
                + (token != null && !token.isBlank() ? "?token=" + token : "");

        try {
            QuoteResponse response = restClient.get()
                    .uri(url)
                    .retrieve()
                    .body(QuoteResponse.class);
            if (response == null || response.results() == null) {
                logger.warn("Market price refresh returned no results.");
                return 0;
            }

            List<AssetRow> updated = new ArrayList<>();
            for (QuoteResult quote : response.results()) {
                AssetRow asset = byTicker.get(quote.symbol());
                if (asset != null && quote.regularMarketPrice() != null) {
                    asset.setPrice(BigDecimal.valueOf(quote.regularMarketPrice()));
                    updated.add(asset);
                }
            }
            assetRepository.saveAll(updated);
            logger.info("Refreshed prices for {} assets.", updated.size());
            return updated.size();
        } catch (Exception e) {
            logger.warn("Market price refresh failed: {}", e.getMessage());
            return 0;
        }
    }

    public record QuoteResponse(List<QuoteResult> results) {}
    public record QuoteResult(String symbol, Double regularMarketPrice) {}
}
