import { Component, ElementRef, HostListener, OnInit, computed, effect, signal, viewChild } from '@angular/core';
import { VocabularyEntry, VocabularyService } from '../vocabulary.service';
import { Direction, OPTION_COUNT, QuizQuestion, buildQuestions, isCorrect } from './quiz-logic';

const ROUND_SIZE = 10;

interface Answer {
  question: QuizQuestion;
  selected: string;
  correct: boolean;
}

@Component({
  selector: 'app-quiz',
  styleUrl: './quiz.css',
  templateUrl: './quiz.html',
})
export class Quiz implements OnInit {
  protected readonly directions: { id: Direction; label: string }[] = [
    { id: 'en-de', label: 'English → German' },
    { id: 'de-en', label: 'German → English' },
    { id: 'mixed', label: 'Mixed' },
  ];
  protected readonly minWords = OPTION_COUNT;

  protected readonly phase = signal<'setup' | 'running' | 'done'>('setup');
  protected readonly direction = signal<Direction>('mixed');
  protected readonly entries = signal<VocabularyEntry[]>([]);
  protected readonly loaded = signal(false);
  protected readonly loadError = signal(false);
  protected readonly questions = signal<QuizQuestion[]>([]);
  protected readonly index = signal(0);
  protected readonly selected = signal<string | null>(null);
  protected readonly answers = signal<Answer[]>([]);

  protected readonly roundSize = computed(() => Math.min(ROUND_SIZE, this.entries().length));
  protected readonly canStart = computed(() => this.entries().length >= OPTION_COUNT);
  protected readonly current = computed(() => this.questions()[this.index()]);
  protected readonly isLast = computed(() => this.index() + 1 >= this.questions().length);
  protected readonly score = computed(() => this.answers().filter((a) => a.correct).length);
  protected readonly missed = computed(() => this.answers().filter((a) => !a.correct));
  protected readonly percent = computed(() => {
    const total = this.questions().length;
    return total === 0 ? 0 : Math.round((this.score() / total) * 100);
  });
  protected readonly progress = computed(() => {
    const total = this.questions().length;
    const done = this.index() + (this.selected() !== null ? 1 : 0);
    return total === 0 ? 0 : (done / total) * 100;
  });

  private readonly nextButton = viewChild<ElementRef<HTMLButtonElement>>('nextBtn');

  constructor(private readonly vocabularyService: VocabularyService) {
    // After answering, move focus to the "Next" button so Enter continues the quiz.
    effect(() => {
      if (this.selected() !== null) {
        setTimeout(() => this.nextButton()?.nativeElement.focus());
      }
    });
  }

  ngOnInit(): void {
    this.vocabularyService.getAll().subscribe({
      next: (entries) => {
        this.entries.set(entries);
        this.loaded.set(true);
      },
      error: () => {
        this.loadError.set(true);
        this.loaded.set(true);
      },
    });
  }

  @HostListener('document:keydown', ['$event'])
  protected onKeydown(event: KeyboardEvent): void {
    if (this.phase() !== 'running' || this.selected() !== null) {
      return;
    }
    const number = Number(event.key);
    const options = this.current().options;
    if (Number.isInteger(number) && number >= 1 && number <= options.length) {
      this.answer(options[number - 1]);
    }
  }

  protected start(): void {
    this.questions.set(buildQuestions(this.entries(), this.direction(), ROUND_SIZE));
    this.index.set(0);
    this.selected.set(null);
    this.answers.set([]);
    this.phase.set('running');
  }

  protected answer(option: string): void {
    if (this.selected() !== null) {
      return;
    }
    const question = this.current();
    this.selected.set(option);
    this.answers.update((answers) => [...answers, { question, selected: option, correct: isCorrect(question, option) }]);
  }

  protected next(): void {
    if (this.isLast()) {
      this.phase.set('done');
      return;
    }
    this.index.update((i) => i + 1);
    this.selected.set(null);
  }

  protected backToSetup(): void {
    this.phase.set('setup');
  }

  protected optionState(option: string): 'idle' | 'correct' | 'wrong' | 'dimmed' {
    if (this.selected() === null) {
      return 'idle';
    }
    if (isCorrect(this.current(), option)) {
      return 'correct';
    }
    return option === this.selected() ? 'wrong' : 'dimmed';
  }

  protected wasCorrect(): boolean {
    const selected = this.selected();
    return selected !== null && isCorrect(this.current(), selected);
  }

  protected languageLabel(question: QuizQuestion): string {
    return `${question.from.toUpperCase()} → ${question.to.toUpperCase()}`;
  }

  protected resultMessage(): string {
    const percent = this.percent();
    if (percent >= 90) {
      return 'Excellent work!';
    }
    if (percent >= 70) {
      return 'Good job!';
    }
    if (percent >= 50) {
      return 'Keep practising, you are getting there.';
    }
    return 'Review the words and try again.';
  }
}
