package com.peek.challenge.repository;

import com.peek.challenge.model.Booking;
import com.peek.challenge.model.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Long> {

    List<Booking> findByEventId(Long eventId);

    List<Booking> findByEventIdAndStatusOrderByCreatedAtAsc(Long eventId, BookingStatus status);

    @Query("SELECT COALESCE(SUM(b.participantCount), 0) FROM Booking b WHERE b.event.id = :eventId AND b.status = :status")
    int sumParticipantCountByEventIdAndStatus(@Param("eventId") Long eventId, @Param("status") BookingStatus status);
}

