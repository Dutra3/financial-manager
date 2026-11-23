package gd.software.financial_manager.infrastructure.services;

import gd.software.financial_manager.infrastructure.persistence.relational.AssetRow;
import gd.software.financial_manager.infrastructure.persistence.relational.AssetTypeRow;
import gd.software.financial_manager.infrastructure.persistence.repository.AssetRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

@ExtendWith(MockitoExtension.class)
class MarketPriceServiceTest {

    @Mock
    private AssetRepository assetRepository;

    private MarketPriceService serviceWithServer(MockRestServiceServer[] holder) {
        RestClient.Builder builder = RestClient.builder();
        holder[0] = MockRestServiceServer.bindTo(builder).build();
        return new MarketPriceService(assetRepository, "", builder.build());
    }

    private AssetRow row(String ticker) {
        return AssetRow.builder()
                .id(UUID.randomUUID())
                .ticker(ticker)
                .name(ticker)
                .assetType(AssetTypeRow.STOCK)
                .price(new BigDecimal("10.00"))
                .build();
    }

    @Test
    void should_update_prices_from_brapi_quotes() {
        AssetRow petr = row("PETR4");
        AssetRow vale = row("VALE3");
        when(assetRepository.findAll()).thenReturn(List.of(petr, vale));

        MockRestServiceServer[] holder = new MockRestServiceServer[1];
        MarketPriceService service = serviceWithServer(holder);
        holder[0].expect(requestTo(org.hamcrest.Matchers.containsString("https://brapi.dev/api/quote/")))
                .andRespond(withSuccess("""
                        {"results":[
                          {"symbol":"PETR4","regularMarketPrice":40.50},
                          {"symbol":"VALE3","regularMarketPrice":65.10}
                        ]}
                        """, MediaType.APPLICATION_JSON));

        int updated = service.refreshPrices();

        assertThat(updated).isEqualTo(2);
        assertThat(petr.getPrice()).isEqualByComparingTo("40.50");
        assertThat(vale.getPrice()).isEqualByComparingTo("65.10");
        verify(assetRepository).saveAll(anyList());
        verify(assetRepository, never()).save(any());
        holder[0].verify();
    }

    @Test
    void should_skip_assets_without_ticker() {
        when(assetRepository.findAll()).thenReturn(List.of(row(null), row("")));

        MockRestServiceServer[] holder = new MockRestServiceServer[1];
        MarketPriceService service = serviceWithServer(holder);

        assertThat(service.refreshPrices()).isZero();
        verify(assetRepository, never()).save(any());
        verify(assetRepository, never()).saveAll(anyList());
    }

    @Test
    void should_return_zero_when_api_fails() {
        when(assetRepository.findAll()).thenReturn(List.of(row("PETR4")));

        MockRestServiceServer[] holder = new MockRestServiceServer[1];
        MarketPriceService service = serviceWithServer(holder);
        holder[0].expect(requestTo(org.hamcrest.Matchers.containsString("brapi.dev")))
                .andRespond(withServerError());

        assertThat(service.refreshPrices()).isZero();
        verify(assetRepository, never()).save(any());
        verify(assetRepository, never()).saveAll(anyList());
    }
}
