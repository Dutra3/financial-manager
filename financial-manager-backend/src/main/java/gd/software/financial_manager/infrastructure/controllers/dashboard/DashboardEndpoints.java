package gd.software.financial_manager.infrastructure.controllers.dashboard;

import gd.software.financial_manager.domain.model.Installment;
import gd.software.financial_manager.domain.usecase.credit.FetchCredit;
import gd.software.financial_manager.domain.model.ArchivedClosing;
import gd.software.financial_manager.domain.usecase.dashboard.MonthlyClosing;
import gd.software.financial_manager.domain.usecase.dashboard.MonthlyClosingArchive;
import gd.software.financial_manager.domain.usecase.dashboard.NetWorth;
import gd.software.financial_manager.infrastructure.dtos.ArchivedClosingDTO;
import gd.software.financial_manager.infrastructure.dtos.NetWorthResponse;
import gd.software.financial_manager.domain.usecase.debit.FetchDebit;
import gd.software.financial_manager.infrastructure.dtos.CreditResponse;
import gd.software.financial_manager.infrastructure.dtos.DebitResponse;
import gd.software.financial_manager.infrastructure.utils.SecurityUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/dashboards")
public class DashboardEndpoints {

    @Autowired
    private FetchDebit fetchDebit;

    @Autowired
    private FetchCredit fetchCredit;

    @Autowired
    private NetWorth netWorth;

    @Autowired
    private MonthlyClosing monthlyClosing;

    @Autowired
    private MonthlyClosingArchive monthlyClosingArchive;

    @GetMapping("/net-worth/{userId}")
    public ResponseEntity<NetWorthResponse> fetchNetWorth(@PathVariable UUID userId) {
        SecurityUtils.requireSameUser(userId);
        BigDecimal accounts = netWorth.accountsBalance(userId);
        BigDecimal investments = netWorth.investmentsValue(userId);

        return ResponseEntity.ok(new NetWorthResponse(accounts, investments, accounts.add(investments)));
    }

    @GetMapping("/monthly-closing/{userId}")
    public ResponseEntity<MonthlyClosing.Summary> fetchMonthlyClosing(@PathVariable UUID userId,
                                                                     @RequestParam int month,
                                                                     @RequestParam int year) {
        SecurityUtils.requireSameUser(userId);
        if (month < 1 || month > 12) {
            throw new IllegalArgumentException("Month must be between 1 and 12.");
        }
        return ResponseEntity.ok(monthlyClosing.forUserAndMonth(userId, month, year));
    }

    @PostMapping("/monthly-closing/{userId}/archive")
    public ResponseEntity<ArchivedClosingDTO> archiveMonth(@PathVariable UUID userId,
                                                           @RequestParam int month,
                                                           @RequestParam int year) {
        SecurityUtils.requireSameUser(userId);
        ArchivedClosing closing = monthlyClosingArchive.close(userId, month, year);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ArchivedClosingDTO.of(closing, monthlyClosingArchive.summaryOf(closing)));
    }

    @GetMapping("/monthly-closing/archived/{userId}")
    public ResponseEntity<List<ArchivedClosingDTO>> listArchived(@PathVariable UUID userId) {
        SecurityUtils.requireSameUser(userId);
        return ResponseEntity.ok(monthlyClosingArchive.list(userId).stream()
                .map(c -> ArchivedClosingDTO.of(c, monthlyClosingArchive.summaryOf(c)))
                .toList());
    }

    @GetMapping("/monthly-closing/archived/{userId}/{month}/{year}")
    public ResponseEntity<ArchivedClosingDTO> fetchArchived(@PathVariable UUID userId,
                                                            @PathVariable int month,
                                                            @PathVariable int year) {
        SecurityUtils.requireSameUser(userId);
        ArchivedClosing closing = monthlyClosingArchive.fetch(userId, month, year);
        return ResponseEntity.ok(ArchivedClosingDTO.of(closing, monthlyClosingArchive.summaryOf(closing)));
    }

    @DeleteMapping("/monthly-closing/archived/{userId}/{month}/{year}")
    public ResponseEntity<Void> reopenMonth(@PathVariable UUID userId,
                                            @PathVariable int month,
                                            @PathVariable int year) {
        SecurityUtils.requireSameUser(userId);
        monthlyClosingArchive.reopen(userId, month, year);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/debits/{id}")
    public ResponseEntity<List<DebitResponse>> fetchAllDebits(@PathVariable UUID id) {
        SecurityUtils.requireSameUser(id);
        List<Installment> debits = fetchDebit.all(id);
        List<DebitResponse> responses = debits.stream()
                .map(debit -> new DebitResponse(debit.amount()))
                .toList();

        return ResponseEntity.status(HttpStatus.OK).body(responses);
    }

    @GetMapping("/credits/{id}")
    public ResponseEntity<List<CreditResponse>> fetchAllCredits(@PathVariable UUID id) {
        SecurityUtils.requireSameUser(id);
        List<Installment> debits = fetchCredit.all(id);
        List<CreditResponse> responses = debits.stream()
                .map(credit -> new CreditResponse(credit.amount()))
                .toList();

        return ResponseEntity.status(HttpStatus.OK).body(responses);
    }
}
