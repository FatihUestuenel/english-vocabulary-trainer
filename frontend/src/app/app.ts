import { Component, signal } from '@angular/core';
import { Docs } from './docs/docs';
import { Quiz } from './quiz/quiz';
import { VocabularyList } from './vocabulary-list/vocabulary-list';

type View = 'vocabulary' | 'quiz' | 'docs';

const TABS: { id: View; label: string }[] = [
  { id: 'vocabulary', label: 'Vocabulary' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'docs', label: 'Documentation' },
];

@Component({
  imports: [VocabularyList, Quiz, Docs],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly tabs = TABS;
  protected readonly view = signal<View>(App.viewFromHash());

  protected select(view: View): void {
    this.view.set(view);
    // Keep the selected tab in the URL so a reload (or a shared link) opens the same view.
    history.replaceState(null, '', `#${view}`);
  }

  private static viewFromHash(): View {
    const hash = window.location.hash.slice(1);
    return TABS.some((tab) => tab.id === hash) ? (hash as View) : 'vocabulary';
  }
}
