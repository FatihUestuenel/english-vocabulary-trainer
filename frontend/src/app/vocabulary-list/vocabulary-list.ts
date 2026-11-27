import { DatePipe } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { VocabularyEntry, VocabularyService } from '../vocabulary.service';

@Component({
  imports: [DatePipe],
  selector: 'app-vocabulary-list',
  styleUrl: './vocabulary-list.css',
  templateUrl: './vocabulary-list.html',
})
export class VocabularyList implements OnInit {
  protected readonly entries = signal<VocabularyEntry[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly editingId = signal<number | null>(null);
  protected readonly loaded = signal(false);

  constructor(private readonly vocabularyService: VocabularyService) {}

  ngOnInit(): void {
    this.loadEntries();
  }

  protected onAdd(wordInput: HTMLInputElement, translationInput: HTMLInputElement): void {
    const word = wordInput.value;
    const translation = translationInput.value;
    if (!word.trim() || !translation.trim()) {
      return;
    }

    this.vocabularyService.add(word, translation).subscribe({
      next: () => {
        wordInput.value = '';
        translationInput.value = '';
        wordInput.focus();
        this.loadEntries();
      },
      error: () => this.error.set('Could not save the word. Please try again.'),
    });
  }

  protected startEdit(id: number): void {
    this.editingId.set(id);
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
  }

  protected saveEdit(id: number, word: string, translation: string): void {
    if (!word.trim() || !translation.trim()) {
      return;
    }

    this.vocabularyService.update(id, word, translation).subscribe({
      next: () => {
        this.editingId.set(null);
        this.loadEntries();
      },
      error: () => this.error.set('Could not update the word. Please try again.'),
    });
  }

  protected deleteEntry(entry: VocabularyEntry): void {
    if (!confirm(`Delete "${entry.word}"?`)) {
      return;
    }

    this.vocabularyService.remove(entry.id).subscribe({
      next: () => this.loadEntries(),
      error: () => this.error.set('Could not delete the word. Please try again.'),
    });
  }

  protected dismissError(): void {
    this.error.set(null);
  }

  private loadEntries(): void {
    this.vocabularyService.getAll().subscribe({
      next: (entries) => {
        this.entries.set(entries);
        this.error.set(null);
        this.loaded.set(true);
      },
      error: () => {
        this.error.set('Cannot reach the server. Is the backend running?');
        this.loaded.set(true);
      },
    });
  }
}
