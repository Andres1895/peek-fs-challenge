import { Component, Input, OnInit, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { EventService } from '../../services/event.service';
import { Booking, Event } from '../../models/event.model';

@Component({
  selector: 'app-booking-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './booking-form.component.html',
  styleUrl: './booking-form.component.scss'
})
export class BookingFormComponent implements OnInit {
  @Input() event!: Event;
  @Output() bookingCreated = new EventEmitter<Booking>();

  form!: FormGroup;
  submitting = false;
  result: Booking | null = null;
  error: string | null = null;

  constructor(private fb: FormBuilder, private eventService: EventService) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      customerEmail: ['', [Validators.required, Validators.email]],
      participantCount: [1, [Validators.required, Validators.min(1)]],
      notes: ['']
    });
  }

  get availableSeats(): number {
    return this.event?.availableSeats ?? 0;
  }

  submit(): void {
    if (this.form.invalid) return;
    this.submitting = true;
    this.error = null;
    this.result = null;

    this.eventService.createBooking({ eventId: this.event.id, ...this.form.value }).subscribe({
      next: (booking) => {
        this.result = booking;
        this.submitting = false;
        this.form.reset({ participantCount: 1 });
        this.bookingCreated.emit(booking);
      },
      error: () => {
        this.error = 'Failed to create booking. Please try again.';
        this.submitting = false;
      }
    });
  }
}
