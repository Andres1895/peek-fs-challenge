package com.peek.challenge.service;

import com.peek.challenge.dto.EventResponse;
import com.peek.challenge.model.BookingStatus;
import com.peek.challenge.model.Event;
import com.peek.challenge.repository.BookingRepository;
import com.peek.challenge.repository.EventRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EventService {

    private final EventRepository eventRepository;
    private final BookingRepository bookingRepository;

    public List<EventResponse> getAllEvents() {
        return eventRepository.findAll().stream().map(this::toResponse).toList();
    }

    public Optional<EventResponse> getEventById(Long id) {
        return eventRepository.findById(id).map(this::toResponse);
    }

    public List<EventResponse> getEventsByDate(LocalDate date) {
        LocalDateTime startOfDay = date.atStartOfDay();
        LocalDateTime endOfDay = date.plusDays(1).atStartOfDay();
        return eventRepository.findByDateRange(startOfDay, endOfDay).stream().map(this::toResponse).toList();
    }

    public List<EventResponse> getEventsByDateRange(LocalDateTime start, LocalDateTime end) {
        return eventRepository.findByDateRange(start, end).stream().map(this::toResponse).toList();
    }

    @Transactional
    public Event createEvent(Event event) {
        return eventRepository.save(event);
    }

    @Transactional
    public Optional<Event> updateEvent(Long id, Event eventDetails) {
        return eventRepository.findById(id)
                .map(event -> {
                    event.setTitle(eventDetails.getTitle());
                    event.setStart(eventDetails.getStart());
                    event.setDuration(eventDetails.getDuration());
                    return eventRepository.save(event);
                });
    }

    @Transactional
    public boolean deleteEvent(Long id) {
        return eventRepository.findById(id)
                .map(event -> {
                    eventRepository.delete(event);
                    return true;
                })
                .orElse(false);
    }

    public EventResponse toResponse(Event event) {
        int confirmed = bookingRepository.sumParticipantCountByEventIdAndStatus(event.getId(), BookingStatus.CONFIRMED);
        int waitlisted = bookingRepository.sumParticipantCountByEventIdAndStatus(event.getId(), BookingStatus.WAITLISTED);
        int available = event.getCapacity() - confirmed;
        return new EventResponse(
                event.getId(),
                event.getTitle(),
                event.getStart(),
                event.getDuration(),
                event.getCapacity(),
                event.getPricePerPerson(),
                confirmed,
                available,
                waitlisted
        );
    }
}
