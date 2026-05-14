package com.peek.challenge.service;

import com.peek.challenge.dto.CreateBookingRequest;
import com.peek.challenge.model.Booking;
import com.peek.challenge.model.BookingStatus;
import com.peek.challenge.model.Event;
import com.peek.challenge.repository.BookingRepository;
import com.peek.challenge.repository.EventRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class BookingService {

    private final BookingRepository bookingRepository;
    private final EventRepository eventRepository;

    public List<Booking> getBookingsByEventId(Long eventId) {
        return bookingRepository.findByEventId(eventId);
    }

    public Optional<Booking> getBookingById(Long id) {
        return bookingRepository.findById(id);
    }

    @Transactional
    public Booking createBooking(CreateBookingRequest req) {
        Event event = eventRepository.findById(req.eventId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));

        int confirmed = bookingRepository.sumParticipantCountByEventIdAndStatus(event.getId(), BookingStatus.CONFIRMED);
        BookingStatus status = (confirmed + req.participantCount() <= event.getCapacity())
                ? BookingStatus.CONFIRMED
                : BookingStatus.WAITLISTED;

        Booking booking = Booking.builder()
                .event(event)
                .firstName(req.firstName())
                .lastName(req.lastName())
                .participantCount(req.participantCount())
                .customerEmail(req.customerEmail())
                .notes(req.notes())
                .status(status)
                .build();

        return bookingRepository.save(booking);
    }

    @Transactional
    public Booking cancelBooking(Long id) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            return booking;
        }

        int freedSeats = booking.getStatus() == BookingStatus.CONFIRMED ? booking.getParticipantCount() : 0;
        booking.setStatus(BookingStatus.CANCELLED);
        bookingRepository.save(booking);

        if (freedSeats > 0) {
            promoteWaitlisted(booking.getEvent().getId(), freedSeats);
        }

        return booking;
    }

    private void promoteWaitlisted(Long eventId, int freedSeats) {
        List<Booking> waitlisted = bookingRepository
                .findByEventIdAndStatusOrderByCreatedAtAsc(eventId, BookingStatus.WAITLISTED);

        for (Booking w : waitlisted) {
            if (freedSeats == 0) break;
            if (w.getParticipantCount() <= freedSeats) {
                w.setStatus(BookingStatus.CONFIRMED);
                bookingRepository.save(w);
                freedSeats -= w.getParticipantCount();
            }
        }
    }
}
