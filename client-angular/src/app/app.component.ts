import { Component } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="app-header">
      <div class="container header-inner">
        <h1>Peek</h1>
        <nav>
          <a routerLink="/dashboard" routerLinkActive="active">Dashboard</a>
          <a routerLink="/calendar" routerLinkActive="active">Calendar</a>
        </nav>
      </div>
    </header>
    <main class="app-main">
      <router-outlet></router-outlet>
    </main>
  `,
  styles: [`
    .app-header {
      background: #3b82f6;
      color: white;
      padding: 1rem 0;

      .header-inner {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }

      h1 { font-size: 1.5rem; font-weight: 700; }

      nav {
        display: flex;
        gap: 1.5rem;
        a {
          color: rgba(255,255,255,0.8);
          text-decoration: none;
          font-size: 0.95rem;
          &.active, &:hover { color: white; font-weight: 600; }
        }
      }
    }

    .app-main { padding: 2rem 0; }
  `]
})
export class AppComponent {}
