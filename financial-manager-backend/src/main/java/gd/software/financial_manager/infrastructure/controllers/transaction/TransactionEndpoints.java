package gd.software.financial_manager.infrastructure.controllers.transaction;

import gd.software.financial_manager.domain.model.Transaction;
import gd.software.financial_manager.domain.usecase.transaction.CreateTransaction;
import gd.software.financial_manager.domain.usecase.transaction.DeleteTransaction;
import gd.software.financial_manager.domain.usecase.transaction.FetchTransaction;
import gd.software.financial_manager.domain.usecase.transaction.ImportTransactions;
import gd.software.financial_manager.infrastructure.dtos.ImportTransactionsDTO;
import gd.software.financial_manager.domain.usecase.transaction.UpdateTransaction;
import gd.software.financial_manager.infrastructure.converts.DtoToTransaction;
import gd.software.financial_manager.infrastructure.converts.TransactionToDTO;
import gd.software.financial_manager.infrastructure.converts.TransactionToResponse;
import gd.software.financial_manager.domain.usecase.transaction.CreateRecurringTransactions;
import gd.software.financial_manager.domain.usecase.transaction.DeleteRecurringSeries;
import gd.software.financial_manager.domain.usecase.transaction.UpdateRecurringSeries;
import gd.software.financial_manager.infrastructure.dtos.RecurringSeriesUpdateDTO;
import gd.software.financial_manager.infrastructure.dtos.RecurringTransactionDTO;
import gd.software.financial_manager.infrastructure.dtos.TransactionDTO;
import gd.software.financial_manager.infrastructure.dtos.TransactionResponse;
import gd.software.financial_manager.infrastructure.utils.SecurityUtils;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/transactions")
public class TransactionEndpoints {

    private static final Logger logger = LoggerFactory.getLogger(TransactionEndpoints.class);

    @Autowired
    private CreateTransaction createTransaction;

    @Autowired
    private FetchTransaction fetchTransaction;

    @Autowired
    private DeleteTransaction deleteTransaction;

    @Autowired
    private UpdateTransaction updateTransaction;

    @Autowired
    private CreateRecurringTransactions createRecurringTransactions;

    @Autowired
    private UpdateRecurringSeries updateRecurringSeries;

    @Autowired
    private DeleteRecurringSeries deleteRecurringSeries;

    @Autowired
    private ImportTransactions importTransactions;

    @PostMapping
    public ResponseEntity<TransactionDTO> save(@Valid @RequestBody TransactionDTO transactionDTO) {
        Transaction transaction = DtoToTransaction.convert(transactionDTO);
        transaction.setUserId(SecurityUtils.resolveUserId(transaction.userId()));
        Transaction savedTransaction = createTransaction.use(transaction);

        logger.info("Created transaction {}.", savedTransaction.name());

        return ResponseEntity.status(HttpStatus.CREATED).body(TransactionToDTO.convert(savedTransaction));
    }

    @PostMapping("/import")
    public ResponseEntity<Map<String, Integer>> importAll(@Valid @RequestBody ImportTransactionsDTO dto) {
        List<ImportTransactions.Row> rows = dto.rows().stream()
                .map(r -> new ImportTransactions.Row(r.name(), r.description(), r.amount(), r.paymentDate(), r.categoryId(), r.externalId()))
                .toList();
        ImportTransactions.Result result = importTransactions.use(SecurityUtils.currentUserId(), dto.accountId(), rows);
        return ResponseEntity.ok(Map.of("imported", result.imported(), "skipped", result.skipped()));
    }

    @PostMapping("/recurring")
    public ResponseEntity<List<TransactionDTO>> saveRecurring(@Valid @RequestBody RecurringTransactionDTO dto) {
        List<Transaction> created = createRecurringTransactions.use(dto.name(), dto.description(), dto.amount(),
                dto.firstPaymentDate(), dto.categoryId(), dto.accountId(), SecurityUtils.currentUserId(),
                dto.occurrences(), dto.frequency());

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(created.stream().map(TransactionToDTO::convert).toList());
    }

    @PutMapping("/recurring/{groupId}")
    public ResponseEntity<Map<String, Integer>> updateRecurring(@PathVariable UUID groupId,
                                                                @Valid @RequestBody RecurringSeriesUpdateDTO dto) {
        int updated = updateRecurringSeries.use(groupId, SecurityUtils.currentUserId(), dto.name(),
                dto.description(), dto.amount(), dto.categoryId(), dto.accountId(), dto.fromDate());
        logger.info("Updated {} transactions in recurring group {}.", updated, groupId);
        return ResponseEntity.ok(Map.of("updated", updated));
    }

    @DeleteMapping("/recurring/{groupId}")
    public ResponseEntity<Map<String, Integer>> deleteRecurring(@PathVariable UUID groupId,
                                                                @RequestParam(required = false)
                                                                @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate) {
        int deleted = deleteRecurringSeries.use(groupId, SecurityUtils.currentUserId(), fromDate);
        logger.info("Deleted {} transactions in recurring group {}.", deleted, groupId);
        return ResponseEntity.ok(Map.of("deleted", deleted));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Page<TransactionResponse>> fetchAllTransactions(@PathVariable UUID id, Pageable pageable) {
        SecurityUtils.requireSameUser(id);
        Page<TransactionResponse> responses = fetchTransaction.all(id, pageable)
                .map(TransactionToResponse::convert);

        return ResponseEntity.status(HttpStatus.OK).body(responses);
    }

    @PutMapping("/{id}")
    public ResponseEntity<TransactionDTO> update(@PathVariable UUID id, @Valid @RequestBody TransactionDTO transactionDTO) {
        Transaction transaction = DtoToTransaction.convert(transactionDTO);
        // The path id is authoritative: a mismatched body id must not redirect the update.
        transaction.setId(id);
        transaction.setUserId(SecurityUtils.resolveUserId(transaction.userId()));
        Transaction updatedTransaction = updateTransaction.use(transaction);

        logger.info("Updated transaction {}.", updatedTransaction.name());

        return ResponseEntity.status(HttpStatus.OK).body(TransactionToDTO.convert(updatedTransaction));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> remove(@PathVariable UUID id) {
        deleteTransaction.remove(id);
        logger.info("Removed transaction with id {}.", id);

        return ResponseEntity.noContent().build();
    }
}
