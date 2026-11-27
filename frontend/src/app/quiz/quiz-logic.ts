import { VocabularyEntry } from '../vocabulary.service';

export type Direction = 'en-de' | 'de-en' | 'mixed';
export type Language = 'en' | 'de';

export interface QuizQuestion {
  prompt: string;
  from: Language;
  to: Language;
  options: string[];
  /** Every option that counts as correct (several words can share one translation). */
  acceptable: string[];
}

export const OPTION_COUNT = 4;

const normalize = (text: string): string => text.trim().toLowerCase();

const textOf = (entry: VocabularyEntry, language: Language): string =>
  language === 'en' ? entry.word : entry.translation;

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function isCorrect(question: QuizQuestion, option: string): boolean {
  return question.acceptable.some((answer) => normalize(answer) === normalize(option));
}

export function buildQuestions(
  entries: readonly VocabularyEntry[],
  direction: Direction,
  count: number,
  random: () => number = Math.random,
): QuizQuestion[] {
  const questions: QuizQuestion[] = [];
  const used = new Set<string>();

  for (const entry of shuffle(entries, random)) {
    if (questions.length >= count) {
      break;
    }

    const from: Language =
      direction === 'mixed' ? (random() < 0.5 ? 'en' : 'de') : direction === 'en-de' ? 'en' : 'de';
    const to: Language = from === 'en' ? 'de' : 'en';
    const prompt = textOf(entry, from);

    // Never ask the same prompt twice in one round.
    const key = `${from}:${normalize(prompt)}`;
    if (used.has(key)) {
      continue;
    }
    used.add(key);

    // All entries sharing this prompt are correct answers, so they must never appear as wrong options.
    const acceptable = entries.filter((e) => normalize(textOf(e, from)) === normalize(prompt)).map((e) => textOf(e, to));
    const blocked = new Set(acceptable.map(normalize));

    const pool = new Map<string, string>();
    for (const e of entries) {
      const answer = textOf(e, to);
      const answerKey = normalize(answer);
      if (!blocked.has(answerKey) && !pool.has(answerKey)) {
        pool.set(answerKey, answer);
      }
    }

    const distractors = shuffle([...pool.values()], random).slice(0, OPTION_COUNT - 1);
    questions.push({
      prompt,
      from,
      to,
      options: shuffle([textOf(entry, to), ...distractors], random),
      acceptable,
    });
  }

  return questions;
}
