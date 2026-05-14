import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { EventService } from '../../services/event.service';
import { Booking, Event } from '../../models/event.model';
import { BookingFormComponent } from '../booking-form/booking-form.component';

@Component({
  selector: 'app-booking-management',
  standalone: true,
  imports: [CommonModule, RouterModule, BookingFormComponent],
  templateUrl: './booking-management.component.html',
  styleUrl: './booking-management.component.scss'
})
export class BookingManagementComponent implements OnInit {
  event: Event | null = null;
  bookings: Booking[] = [];
  loading = false;
  error: string | null = null;

  constructor(private route: ActivatedRoute, private eventService: EventService) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.load(id);
  }

  private load(id: number): void {
    this.loading = true;
    this.eventService.getEventById(id).subscribe({
      next: (event) => {
        this.event = event;
        this.loadBookings(id);
      },
      error: () => { this.error = 'Event not found.'; this.loading = false; }
    });
  }

  private loadBookings(eventId: number): void {
    this.eventService.getBookingsByEventId(eventId).subscribe({
      next: (bookings) => { this.bookings = bookings; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  get confirmed(): Booking[] {
    return this.bookings.filter(b => b.status === 'CONFIRMED' || b.status === 'CANCELLED');
  }

  get waitlisted(): Booking[] {
    return this.bookings.filter(b => b.status === 'WAITLISTED');
  }

  get occupancyLabel(): string {
    if (!this.event) return '';
    return `${this.event.confirmedParticipants} / ${this.event.capacity} booked`;
  }

  cancel(bookingId: number): void {
    this.eventService.cancelBooking(bookingId).subscribe({
      next: () => this.load(this.event!.id),
      error: () => alert('Failed to cancel booking.')
    });
  }

  onBookingCreated(): void {
    this.load(this.event!.id);
  }

  formatDateTime(isoString: string): string {
    const d = new Date(isoString);
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
      + ' · ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }
}
