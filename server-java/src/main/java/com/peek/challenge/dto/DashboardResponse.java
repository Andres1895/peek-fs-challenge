package com.peek.challenge.dto;

import java.time.LocalDate;
import java.util.List;

public record DashboardResponse(
        LocalDate date,
        int totalEvents,
        int confirmedParticipants,
        int availableSeats,
        int waitlistedCount,
        List<EventResponse> events
) {}
