import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { EventService } from '../../services/event.service';
import { Event } from '../../models/event.model';

@Component({
  selector: 'app-calendar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './calendar.component.html',
  styleUrl: './calendar.component.scss'
})
export class CalendarComponent implements OnInit {
  events: Event[] = [];
  selectedDate: Date = new Date();
  loading = false;
  error: string | null = null;

  hours: number[] = Array.from({ length: 13 }, (_, i) => i + 8);

  constructor(private eventService: EventService, private router: Router) {}

  ngOnInit(): void {
    this.loadEvents();
  }

  loadEvents(): void {
    this.loading = true;
    this.error = null;
    this.eventService.getEventsByDate(this.formatDate(this.selectedDate)).subscribe({
      next: (events) => { this.events = events; this.loading = false; },
      error: () => { this.error = 'Failed to load events.'; this.loading = false; }
    });
  }

  previousDay(): void { this.selectedDate = new Date(this.selectedDate.getTime() - 86400000); this.loadEvents(); }
  nextDay(): void     { this.selectedDate = new Date(this.selectedDate.getTime() + 86400000); this.loadEvents(); }
  goToToday(): void   { this.selectedDate = new Date(); this.loadEvents(); }

  onEventClick(event: Event): void {
    this.router.navigate(['/events', event.id, 'bookings']);
  }

  capacityClass(event: Event): string {
    if (event.availableSeats === 0) return 'cap-red';
    if (event.availableSeats / event.capacity > 0.5) return 'cap-green';
    return 'cap-yellow';
  }

  capacityLabel(event: Event): string {
    if (event.availableSeats === 0) return 'Full';
    if (event.availableSeats / event.capacity > 0.5) return `${event.availableSeats} left`;
    return 'Limited';
  }

  formatDate(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  formatDisplayDate(date: Date): string {
    return date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  }

  formatHour(hour: number): string {
    const suffix = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour > 12 ? hour - 12 : hour;
    return `${displayHour}:00 ${suffix}`;
  }

  getEventPosition(event: Event): { top: string; height: string } {
    const startTime = new Date(event.start);
    const startHour = startTime.getHours() + startTime.getMinutes() / 60;
    return { top: `${(startHour - 8) * 60}px`, height: `${event.duration}px` };
  }

  formatEventTime(event: Event): string {
    return new Date(event.start).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }
}
