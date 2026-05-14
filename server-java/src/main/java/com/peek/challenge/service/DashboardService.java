package com.peek.challenge.service;

import com.peek.challenge.dto.DashboardResponse;
import com.peek.challenge.dto.EventResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DashboardService {

    private final EventService eventService;

    public DashboardResponse getToday() {
        LocalDate today = LocalDate.now();
        List<EventResponse> events = eventService.getEventsByDate(today);

        int confirmedParticipants = events.stream().mapToInt(EventResponse::confirmedParticipants).sum();
        int availableSeats = events.stream().mapToInt(EventResponse::availableSeats).sum();
        int waitlistedCount = events.stream().mapToInt(EventResponse::waitlistedCount).sum();

        return new DashboardResponse(today, events.size(), confirmedParticipants, availableSeats, waitlistedCount, events);
    }
}
