package gd.software.financial_manager.domain.usecase.transaction;

import gd.software.financial_manager.domain.usecase.collections.AllTransactions;
import gd.software.financial_manager.infrastructure.utils.SecurityUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.UUID;

@Service
public class DeleteRecurringSeries {

    private static final Logger logger = LoggerFactory.getLogger(DeleteRecurringSeries.class);

    private final AllTransactions allTransactions;

    public DeleteRecurringSeries(AllTransactions allTransactions) {
        this.allTransactions = allTransactions;
    }

    @Transactional
    public int use(UUID groupId, UUID userId, LocalDate fromDate) {
        UUID owner = SecurityUtils.resolveUserId(userId);
        int deleted = allTransactions.removeByRecurringGroup(groupId, owner, fromDate);
        logger.info("Deleted {} occurrences of recurring group {} for user {}.", deleted, groupId, owner);
        return deleted;
    }
}
