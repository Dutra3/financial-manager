package gd.software.financial_manager.domain.usecase.importrule;

import gd.software.financial_manager.domain.model.Account;
import gd.software.financial_manager.domain.model.AccountType;
import gd.software.financial_manager.domain.model.Category;
import gd.software.financial_manager.domain.model.CategoryType;
import gd.software.financial_manager.domain.model.ImportRule;
import gd.software.financial_manager.domain.usecase.collections.AllAccounts;
import gd.software.financial_manager.domain.usecase.collections.AllCategories;
import gd.software.financial_manager.domain.usecase.collections.AllImportRules;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ImportRulesTest {

    @Mock private AllImportRules allImportRules;
    @Mock private AllCategories allCategories;
    @Mock private AllAccounts allAccounts;

    @InjectMocks private ImportRules importRules;

    private static final UUID USER_ID = UUID.randomUUID();
    private static final UUID CATEGORY_ID = UUID.randomUUID();
    private static final UUID ACCOUNT_ID = UUID.randomUUID();

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    private void authenticate() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(USER_ID.toString(), null, List.of()));
    }

    private ImportRule input(UUID accountId) {
        return new ImportRule(null, null, accountId, ImportRule.MatchType.MEMO, "  UBER*  ",
                ImportRule.Direction.DEBIT, new Category(CATEGORY_ID));
    }

    private void stubs(UUID accountId) {
        authenticate();
        when(allCategories.by(CATEGORY_ID)).thenReturn(Optional.of(
                new Category(CATEGORY_ID, "Transport", CategoryType.DEBIT)));
        if (accountId != null) {
            when(allAccounts.byId(accountId)).thenReturn(Optional.of(
                    new Account(ACCOUNT_ID, "Checking", AccountType.CHECKING, BigDecimal.ZERO, USER_ID)));
        }
    }

    @Test
    void should_save_a_rule_scoped_to_the_authenticated_user_and_account() {
        stubs(ACCOUNT_ID);
        when(allImportRules.save(any())).thenAnswer(inv -> inv.getArgument(0));

        ImportRule saved = importRules.save(input(ACCOUNT_ID));

        assertThat(saved.userId()).isEqualTo(USER_ID);
        assertThat(saved.accountId()).isEqualTo(ACCOUNT_ID);
        assertThat(saved.pattern()).isEqualTo("UBER*");
        verify(allImportRules).save(saved);
    }

    @Test
    void should_reject_blank_pattern_and_unknown_category() {
        authenticate();
        ImportRule blank = new ImportRule(null, null, null, ImportRule.MatchType.MEMO, "  ",
                ImportRule.Direction.ANY, new Category(CATEGORY_ID));
        assertThatThrownBy(() -> importRules.save(blank)).isInstanceOf(IllegalArgumentException.class);

        when(allCategories.by(CATEGORY_ID)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> importRules.save(input(null)))
                .isInstanceOf(jakarta.persistence.EntityNotFoundException.class);
        verify(allImportRules, never()).save(any());
    }

    @Test
    void should_reject_an_account_owned_by_another_user() {
        UUID otherUser = UUID.randomUUID();
        stubs(ACCOUNT_ID);
        when(allAccounts.byId(ACCOUNT_ID)).thenReturn(Optional.of(
                new Account(ACCOUNT_ID, "Checking", AccountType.CHECKING, BigDecimal.ZERO, otherUser)));

        assertThatThrownBy(() -> importRules.save(input(ACCOUNT_ID))).isInstanceOf(AccessDeniedException.class);
        verify(allImportRules, never()).save(any());
    }

    @Test
    void fetch_should_return_global_rules_and_rules_of_the_requested_account() {
        authenticate();
        UUID otherAccount = UUID.randomUUID();
        Category category = new Category(CATEGORY_ID, "Transport", CategoryType.DEBIT);
        ImportRule global = new ImportRule(UUID.randomUUID(), USER_ID, null, ImportRule.MatchType.MEMO, "UBER", ImportRule.Direction.DEBIT, category);
        ImportRule mine = new ImportRule(UUID.randomUUID(), USER_ID, ACCOUNT_ID, ImportRule.MatchType.TRNTYPE, "DEBIT", ImportRule.Direction.ANY, category);
        ImportRule theirs = new ImportRule(UUID.randomUUID(), USER_ID, otherAccount, ImportRule.MatchType.MEMO, "X", ImportRule.Direction.ANY, category);
        when(allImportRules.byUserId(USER_ID)).thenReturn(List.of(global, mine, theirs));

        assertThat(importRules.fetch(ACCOUNT_ID)).containsExactlyInAnyOrder(global, mine);
        assertThat(importRules.fetch(otherAccount)).containsExactlyInAnyOrder(global, theirs);
    }

    @Test
    void remove_should_refuse_rules_of_another_user() {
        UUID otherUser = UUID.randomUUID();
        UUID ruleId = UUID.randomUUID();
        Category category = new Category(CATEGORY_ID, "Transport", CategoryType.DEBIT);
        when(allImportRules.byId(ruleId)).thenReturn(Optional.of(
                new ImportRule(ruleId, otherUser, null, ImportRule.MatchType.MEMO, "X", ImportRule.Direction.ANY, category)));
        authenticate();

        assertThatThrownBy(() -> importRules.remove(ruleId)).isInstanceOf(AccessDeniedException.class);
        verify(allImportRules, never()).remove(any());
    }
}
