import { Component } from '@angular/core';

/**
 * Technical documentation page. Static content that mirrors TECHNICAL_DESCRIPTION.md in the repository root;
 * keep both in sync when the architecture changes.
 */
@Component({
  selector: 'app-docs',
  styleUrl: './docs.css',
  templateUrl: './docs.html',
})
export class Docs {
  // In-page navigation without touching the URL hash, which the app uses to remember the selected tab.
  protected scrollTo(id: string): void {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
