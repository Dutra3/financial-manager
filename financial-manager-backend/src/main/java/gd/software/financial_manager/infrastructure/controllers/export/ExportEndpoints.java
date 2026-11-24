package gd.software.financial_manager.infrastructure.controllers.export;

import gd.software.financial_manager.domain.model.Budget;
import gd.software.financial_manager.domain.model.Goal;
import gd.software.financial_manager.domain.model.Transaction;
import gd.software.financial_manager.domain.usecase.collections.AllBudgets;
import gd.software.financial_manager.domain.usecase.collections.AllGoals;
import gd.software.financial_manager.domain.usecase.collections.AllTransactions;
import gd.software.financial_manager.infrastructure.utils.SecurityUtils;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.io.PrintWriter;
import java.util.UUID;

@RestController
@RequestMapping("/export")
public class ExportEndpoints {

    @Autowired
    private AllTransactions allTransactions;

    @Autowired
    private AllGoals allGoals;

    @Autowired
    private AllBudgets allBudgets;

    @GetMapping("/transactions/{userId}")
    public void exportTransactions(@PathVariable UUID userId, HttpServletResponse response) throws Exception {
        SecurityUtils.requireSameUser(userId);
        response.setContentType("text/csv");
        response.setHeader("Content-Disposition", "attachment; filename=transactions.csv");

        var transactions = allTransactions.allBy(userId);

        PrintWriter writer = response.getWriter();
        writer.println("ID,Name,Description,Amount,PaymentDate,Category,Type");

        for (Transaction t : transactions) {
            writer.printf("%s,%s,%s,%s,%s,%s,%s%n",
                    t.id() != null ? t.id() : "",
                    escape(t.name()),
                    escape(t.description()),
                    t.amount() != null ? t.amount() : "",
                    t.paymentDate() != null ? t.paymentDate() : "",
                    t.category() != null ? escape(t.category().name()) : "",
                    t.category() != null ? t.category().type() : ""
            );
        }
        writer.flush();
    }

    @GetMapping("/goals/{userId}")
    public void exportGoals(@PathVariable UUID userId, HttpServletResponse response) throws Exception {
        SecurityUtils.requireSameUser(userId);
        response.setContentType("text/csv");
        response.setHeader("Content-Disposition", "attachment; filename=goals.csv");

        var goals = allGoals.byUserId(userId);

        PrintWriter writer = response.getWriter();
        writer.println("ID,Name,Description,TargetDate,TargetAmount,SavedAmount,Achieved");

        for (Goal g : goals) {
            writer.printf("%s,%s,%s,%s,%s,%s,%s%n",
                    g.id() != null ? g.id() : "",
                    escape(g.name()),
                    escape(g.description()),
                    g.targetDate() != null ? g.targetDate() : "",
                    g.targetAmount() != null ? g.targetAmount() : "",
                    g.savedAmount() != null ? g.savedAmount() : "",
                    g.isAchieved() != null ? g.isAchieved() : ""
            );
        }
        writer.flush();
    }

    @GetMapping("/budgets/{userId}")
    public void exportBudgets(@PathVariable UUID userId, HttpServletResponse response) throws Exception {
        SecurityUtils.requireSameUser(userId);
        response.setContentType("text/csv");
        response.setHeader("Content-Disposition", "attachment; filename=budgets.csv");

        var budgets = allBudgets.byUserId(userId);

        PrintWriter writer = response.getWriter();
        writer.println("ID,CategoryId,Amount,Month,Year");

        for (Budget b : budgets) {
            writer.printf("%s,%s,%s,%s,%s%n",
                    b.id() != null ? b.id() : "",
                    b.categoryId() != null ? b.categoryId() : "",
                    b.amount() != null ? b.amount() : "",
                    b.month() != null ? b.month() : "",
                    b.year() != null ? b.year() : ""
            );
        }
        writer.flush();
    }

    private String escape(String value) {
        if (value == null) return "";
        String sanitized = value;
        if (!sanitized.isEmpty() && "=+-@\t\r".indexOf(sanitized.charAt(0)) >= 0) {
            sanitized = "'" + sanitized;
        }
        if (sanitized.contains(",") || sanitized.contains("\"") || sanitized.contains("\n")) {
            return "\"" + sanitized.replace("\"", "\"\"") + "\"";
        }
        return sanitized;
    }
}
