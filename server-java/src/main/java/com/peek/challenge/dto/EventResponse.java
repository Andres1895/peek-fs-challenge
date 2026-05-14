package com.peek.challenge.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record EventResponse(
        Long id,
        String title,
        LocalDateTime start,
        Integer duration,
        Integer capacity,
        BigDecimal pricePerPerson,
        int confirmedParticipants,
        int availableSeats,
        int waitlistedCount
) {}
