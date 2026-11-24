package gd.software.financial_manager.domain.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public class Goal {

    private UUID id;
    private String name;
    private String description;
    private LocalDate targetDate;
    private BigDecimal targetAmount;
    private BigDecimal savedAmount;
    private Boolean isAchieved;
    private UUID userId;

    public Goal(UUID id, String name, String description, LocalDate targetDate, BigDecimal targetAmount, Boolean isAchieved) {
        this(id, name, description, targetDate, targetAmount, BigDecimal.ZERO, isAchieved, null);
    }

    public Goal(UUID id, String name, String description, LocalDate targetDate, BigDecimal targetAmount, Boolean isAchieved,
                UUID userId) {
        this(id, name, description, targetDate, targetAmount, BigDecimal.ZERO, isAchieved, userId);
    }

    public Goal(UUID id, String name, String description, LocalDate targetDate, BigDecimal targetAmount,
                BigDecimal savedAmount, Boolean isAchieved) {
        this(id, name, description, targetDate, targetAmount, savedAmount, isAchieved, null);
    }

    public Goal(UUID id, String name, String description, LocalDate targetDate, BigDecimal targetAmount,
                BigDecimal savedAmount, Boolean isAchieved, UUID userId) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.targetDate = targetDate;
        this.targetAmount = targetAmount;
        this.savedAmount = savedAmount != null ? savedAmount : BigDecimal.ZERO;
        this.isAchieved = isAchieved;
        this.userId = userId;
    }

    public UUID id() {
        return id;
    }

    public String name() {
        return name;
    }

    public String description() {
        return description;
    }

    public LocalDate targetDate() {
        return targetDate;
    }

    public BigDecimal targetAmount() {
        return targetAmount;
    }

    public BigDecimal savedAmount() {
        return savedAmount;
    }

    public void setSavedAmount(BigDecimal savedAmount) {
        this.savedAmount = savedAmount;
    }

    public Boolean isAchieved() {
        return isAchieved;
    }

    public void setIsAchieved(Boolean isAchieved) {
        this.isAchieved = isAchieved;
    }

    public UUID userId() {
        return userId;
    }

    public void setUserId(UUID userId) {
        this.userId = userId;
    }
}
