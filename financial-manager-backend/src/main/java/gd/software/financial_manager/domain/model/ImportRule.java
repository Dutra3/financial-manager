package gd.software.financial_manager.domain.model;

import java.util.UUID;

public class ImportRule {

    public enum MatchType { MEMO, TRNTYPE }
    public enum Direction { ANY, DEBIT, CREDIT }

    private UUID id;
    private UUID userId;
    private UUID accountId;
    private MatchType matchType;
    private String pattern;
    private Direction direction;
    private Category category;

    public ImportRule(UUID id, UUID userId, UUID accountId, MatchType matchType, String pattern,
                      Direction direction, Category category) {
        this.id = id;
        this.userId = userId;
        this.accountId = accountId;
        this.matchType = matchType;
        this.pattern = pattern;
        this.direction = direction;
        this.category = category;
    }

    public UUID id() { return id; }
    public UUID userId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public UUID accountId() { return accountId; }
    public MatchType matchType() { return matchType; }
    public String pattern() { return pattern; }
    public Direction direction() { return direction; }
    public Category category() { return category; }
}
