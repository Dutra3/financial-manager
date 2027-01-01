package gd.software.financial_manager.domain.model;

import java.time.Instant;
import java.util.UUID;

public record ArchivedClosing(UUID id, UUID userId, int month, int year, Instant closedAt, String payload) {}
