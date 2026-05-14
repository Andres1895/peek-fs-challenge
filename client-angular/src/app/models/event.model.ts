export interface Event {
  id: number;
  title: string;
  start: string;
  duration: number;
  capacity: number;
  pricePerPerson: number;
  confirmedParticipants: number;
  availableSeats: number;
  waitlistedCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Booking {
  id: number;
  firstName: string;
  lastName: string;
  participantCount: number;
  customerEmail: string;
  notes?: string;
  status: 'CONFIRMED' | 'CANCELLED' | 'WAITLISTED';
  eventId?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateBookingRequest {
  eventId: number;
  firstName: string;
  lastName: string;
  participantCount: number;
  customerEmail: string;
  notes?: string;
}

export interface DashboardResponse {
  date: string;
  totalEvents: number;
  confirmedParticipants: number;
  availableSeats: number;
  waitlistedCount: number;
  events: Event[];
}
