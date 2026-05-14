import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'dashboard',
    loadComponent: () => import('./components/dashboard/dashboard.component').then(m => m.DashboardComponent)
  },
  {
    path: 'calendar',
    loadComponent: () => import('./components/calendar/calendar.component').then(m => m.CalendarComponent)
  },
  {
    path: 'events/:id/bookings',
    loadComponent: () => import('./components/booking-management/booking-management.component').then(m => m.BookingManagementComponent)
  },
  { path: '**', redirectTo: 'dashboard' }
];
