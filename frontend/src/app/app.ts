import { Component, ElementRef, afterRenderEffect, inject, viewChild } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Notifications } from './core/notifications';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    <router-outlet />
    <div #zone class="notifications" popover="manual" aria-live="polite">
      @for (n of notifications.liste(); track n.id) {
        <div class="notification" [class.erreur]="n.erreur">
          <span>{{ n.texte }}</span>
          <button type="button" aria-label="Fermer" (click)="notifications.fermer(n.id)">×</button>
        </div>
      }
    </div>
  `,
})
export class App {
  protected readonly notifications = inject(Notifications);
  private readonly zone = viewChild.required<ElementRef<HTMLElement>>('zone');

  constructor() {
    // Rouvrir la zone la replace au premier plan, devant une éventuelle fenêtre modale.
    afterRenderEffect(() => {
      const zone = this.zone().nativeElement;
      const visible = this.notifications.liste().length > 0;
      if (zone.matches(':popover-open')) {
        zone.hidePopover();
      }
      if (visible) {
        zone.showPopover();
      }
    });
  }
}
