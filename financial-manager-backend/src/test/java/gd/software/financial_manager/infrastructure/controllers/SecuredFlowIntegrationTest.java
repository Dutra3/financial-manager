package gd.software.financial_manager.infrastructure.controllers;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import gd.software.financial_manager.infrastructure.dtos.AccountDTO;
import gd.software.financial_manager.infrastructure.dtos.CategoryData;
import gd.software.financial_manager.infrastructure.persistence.relational.UserRow;
import gd.software.financial_manager.infrastructure.persistence.repository.UserRepository;
import gd.software.financial_manager.infrastructure.utils.JwtUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "security.enabled=true")
class SecuredFlowIntegrationTest {

    @LocalServerPort
    private int port;

    @Autowired
    private TestRestTemplate restTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JwtUtil jwtUtil;

    private UUID userId;
    private String email;
    private HttpHeaders authHeaders;

    @BeforeEach
    void setUp() {
        email = "flow-" + UUID.randomUUID() + "@test.com";
        UserRow user = userRepository.save(UserRow.builder().email(email).password("secret").build());
        userId = user.getId();

        String token = jwtUtil.generateToken(userId.toString(), email);
        authHeaders = new HttpHeaders();
        authHeaders.setContentType(MediaType.APPLICATION_JSON);
        authHeaders.setBearerAuth(token);
    }

    private String url(String path) {
        return "http://localhost:" + port + "/api" + path;
    }

    private AccountDTO createAccount(String name, String type, String balance) {
        AccountDTO body = new AccountDTO(null, name, type, new BigDecimal(balance), null);
        ResponseEntity<AccountDTO> response = restTemplate.exchange(
                url("/accounts"), HttpMethod.POST, new HttpEntity<>(body, authHeaders), AccountDTO.class);
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        return response.getBody();
    }

    @Test
    void should_transfer_between_accounts_and_update_balances() {
        AccountDTO checking = createAccount("Checking", "CHECKING", "1000.00");
        AccountDTO savings = createAccount("Savings", "SAVINGS", "500.00");

        Map<String, Object> transfer = Map.of(
                "fromAccountId", checking.id(),
                "toAccountId", savings.id(),
                "amount", new BigDecimal("400.00"),
                "date", LocalDate.now().toString(),
                "description", "Move to savings");

        ResponseEntity<Void> transferResponse = restTemplate.exchange(
                url("/transfers"), HttpMethod.POST, new HttpEntity<>(transfer, authHeaders), Void.class);
        assertThat(transferResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);

        ResponseEntity<List<AccountDTO>> accounts = restTemplate.exchange(
                url("/accounts/" + userId), HttpMethod.GET, new HttpEntity<>(authHeaders),
                new org.springframework.core.ParameterizedTypeReference<>() {
                });
        assertThat(accounts.getStatusCode()).isEqualTo(HttpStatus.OK);

        AccountDTO updatedChecking = accounts.getBody().stream()
                .filter(a -> a.id().equals(checking.id())).findFirst().orElseThrow();
        AccountDTO updatedSavings = accounts.getBody().stream()
                .filter(a -> a.id().equals(savings.id())).findFirst().orElseThrow();

        assertThat(updatedChecking.currentBalance()).isEqualByComparingTo("600.00");
        assertThat(updatedSavings.currentBalance()).isEqualByComparingTo("900.00");
    }

    @Test
    void should_reject_transfer_to_same_account() {
        AccountDTO account = createAccount("Only", "CASH", "100.00");

        Map<String, Object> transfer = Map.of(
                "fromAccountId", account.id(),
                "toAccountId", account.id(),
                "amount", new BigDecimal("10.00"),
                "date", LocalDate.now().toString());

        ResponseEntity<JsonNode> response = restTemplate.exchange(
                url("/transfers"), HttpMethod.POST, new HttpEntity<>(transfer, authHeaders), JsonNode.class);
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void should_create_update_and_delete_recurring_series() throws Exception {
        CategoryData category = new CategoryData(null, "Salary", "CREDIT");
        ResponseEntity<CategoryData> categoryResponse = restTemplate.exchange(
                url("/categories"), HttpMethod.POST, new HttpEntity<>(category, authHeaders), CategoryData.class);
        assertThat(categoryResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        UUID categoryId = categoryResponse.getBody().id();

        Map<String, Object> recurring = Map.of(
                "name", "Monthly Salary",
                "description", "Payroll",
                "amount", new BigDecimal("3000.00"),
                "firstPaymentDate", LocalDate.now().toString(),
                "categoryId", categoryId.toString(),
                "occurrences", 3,
                "frequency", "MONTHLY");

        ResponseEntity<JsonNode> created = restTemplate.exchange(
                url("/transactions/recurring"), HttpMethod.POST, new HttpEntity<>(recurring, authHeaders),
                JsonNode.class);
        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(created.getBody()).hasSize(3);

        ResponseEntity<JsonNode> page = restTemplate.exchange(
                url("/transactions/" + userId), HttpMethod.GET, new HttpEntity<>(authHeaders), JsonNode.class);
        JsonNode first = page.getBody().get("content").get(0);
        UUID groupId = UUID.fromString(first.get("recurringGroupId").asText());

        Map<String, Object> update = Map.of(
                "name", "Monthly Salary",
                "description", "Payroll v2",
                "amount", new BigDecimal("3200.00"),
                "categoryId", categoryId.toString(),
                "fromDate", LocalDate.now().plusMonths(1).toString());

        ResponseEntity<JsonNode> updated = restTemplate.exchange(
                url("/transactions/recurring/" + groupId), HttpMethod.PUT,
                new HttpEntity<>(update, authHeaders), JsonNode.class);
        assertThat(updated.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(updated.getBody().get("updated").asInt()).isEqualTo(2);

        ResponseEntity<JsonNode> deleted = restTemplate.exchange(
                url("/transactions/recurring/" + groupId + "?fromDate=" + LocalDate.now().plusMonths(1)),
                HttpMethod.DELETE, new HttpEntity<>(authHeaders), JsonNode.class);
        assertThat(deleted.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(deleted.getBody().get("deleted").asInt()).isEqualTo(2);
    }

    @Test
    void should_list_and_revoke_sessions() {
        JsonNode login1 = login();
        JsonNode login2 = login();
        String refreshToken1 = login1.get("refreshToken").asText();
        String refreshToken2 = login2.get("refreshToken").asText();
        String accessToken = login2.get("token").asText();

        HttpHeaders sessionHeaders = new HttpHeaders();
        sessionHeaders.setBearerAuth(accessToken);
        sessionHeaders.add(HttpHeaders.COOKIE, "fm_refresh_token=" + refreshToken2);

        ResponseEntity<JsonNode> sessions = restTemplate.exchange(
                url("/auth/sessions"), HttpMethod.GET, new HttpEntity<>(sessionHeaders), JsonNode.class);
        assertThat(sessions.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(sessions.getBody()).hasSize(2);

        JsonNode current = java.util.stream.StreamSupport.stream(sessions.getBody().spliterator(), false)
                .filter(s -> s.get("current").asBoolean()).findFirst().orElseThrow();
        JsonNode other = java.util.stream.StreamSupport.stream(sessions.getBody().spliterator(), false)
                .filter(s -> !s.get("current").asBoolean()).findFirst().orElseThrow();
        UUID otherId = UUID.fromString(other.get("id").asText());
        assertThat(current.get("current").asBoolean()).isTrue();

        ResponseEntity<Void> revoked = restTemplate.exchange(
                url("/auth/sessions/" + otherId), HttpMethod.DELETE,
                new HttpEntity<>(sessionHeaders), Void.class);
        assertThat(revoked.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);

        HttpHeaders refreshHeaders = new HttpHeaders();
        refreshHeaders.setContentType(MediaType.APPLICATION_JSON);
        ResponseEntity<JsonNode> refresh = restTemplate.exchange(
                url("/auth/refresh"), HttpMethod.POST,
                new HttpEntity<>(Map.of("refreshToken", refreshToken1), refreshHeaders), JsonNode.class);
        assertThat(refresh.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);

        // Presenting the revoked token triggers reuse detection, which revokes all sessions.
        ResponseEntity<JsonNode> refresh2 = restTemplate.exchange(
                url("/auth/refresh"), HttpMethod.POST,
                new HttpEntity<>(Map.of("refreshToken", refreshToken2), refreshHeaders), JsonNode.class);
        assertThat(refresh2.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    private JsonNode login() {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        ResponseEntity<JsonNode> response = restTemplate.exchange(
                url("/auth/login"), HttpMethod.POST,
                new HttpEntity<>(Map.of("email", email, "password", "secret"), headers), JsonNode.class);
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        return response.getBody();
    }

    @Test
    void should_reject_requests_without_token() {
        ResponseEntity<JsonNode> response = restTemplate.getForEntity(
                url("/accounts/" + userId), JsonNode.class);
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
    }
}
