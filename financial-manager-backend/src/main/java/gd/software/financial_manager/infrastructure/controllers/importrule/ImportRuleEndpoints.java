package gd.software.financial_manager.infrastructure.controllers.importrule;

import gd.software.financial_manager.domain.model.ImportRule;
import gd.software.financial_manager.domain.usecase.importrule.ImportRules;
import gd.software.financial_manager.infrastructure.dtos.ImportRuleDTO;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/import-rules")
public class ImportRuleEndpoints {

    @Autowired
    private ImportRules importRules;

    @PostMapping
    public ResponseEntity<ImportRuleDTO> save(@Valid @RequestBody ImportRuleDTO dto) {
        ImportRule saved = importRules.save(dto.toDomain());
        return ResponseEntity.status(HttpStatus.CREATED).body(toDTO(saved));
    }

    @GetMapping
    public ResponseEntity<List<ImportRuleDTO>> fetch(@RequestParam(required = false) UUID accountId) {
        return ResponseEntity.ok(importRules.fetch(accountId).stream().map(ImportRuleEndpoints::toDTO).toList());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> remove(@PathVariable UUID id) {
        importRules.remove(id);
        return ResponseEntity.noContent().build();
    }

    private static ImportRuleDTO toDTO(ImportRule rule) {
        return new ImportRuleDTO(rule.id(), rule.accountId(), rule.matchType(), rule.pattern(),
                rule.direction(), rule.category().id());
    }
}
