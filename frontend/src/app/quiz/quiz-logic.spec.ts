import { VocabularyEntry } from '../vocabulary.service';
import { OPTION_COUNT, buildQuestions, isCorrect } from './quiz-logic';

const entry = (id: number, word: string, translation: string): VocabularyEntry => ({
  id,
  word,
  translation,
  created_at: '2026-01-01T00:00:00Z',
});

const ENTRIES = [
  entry(1, 'to achieve', 'erreichen'),
  entry(2, 'attitude', 'Einstellung'),
  entry(3, 'reliable', 'zuverlässig'),
  entry(4, 'lack', 'Mangel'),
  entry(5, 'shortage', 'Mangel'),
  entry(6, 'proud', 'stolz'),
  entry(7, 'polite', 'höflich'),
];

// Deterministic pseudo random numbers, so the tests do not flake.
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('buildQuestions', () => {
  it('creates the requested number of questions with unique options that contain a correct answer', () => {
    const questions = buildQuestions(ENTRIES, 'mixed', 5, seeded(1));

    expect(questions).toHaveLength(5);
    for (const question of questions) {
      expect(question.options).toHaveLength(OPTION_COUNT);
      expect(new Set(question.options.map((o) => o.toLowerCase())).size).toBe(OPTION_COUNT);
      expect(question.options.filter((o) => isCorrect(question, o))).toHaveLength(1);
    }
  });

  it('asks only English prompts for en-de and only German prompts for de-en', () => {
    const enDe = buildQuestions(ENTRIES, 'en-de', 7, seeded(2));
    const deEn = buildQuestions(ENTRIES, 'de-en', 7, seeded(3));

    expect(enDe.every((q) => q.from === 'en' && q.to === 'de')).toBe(true);
    expect(deEn.every((q) => q.from === 'de' && q.to === 'en')).toBe(true);
  });

  it('accepts every word that shares a translation and never offers the other one as a wrong option', () => {
    const questions = buildQuestions(ENTRIES, 'de-en', 7, seeded(4));
    const mangel = questions.find((q) => q.prompt === 'Mangel');

    expect(mangel).toBeDefined();
    expect(mangel!.acceptable.sort()).toEqual(['lack', 'shortage']);
    expect(mangel!.options.filter((o) => isCorrect(mangel!, o))).toHaveLength(1);
  });

  it('never asks the same prompt twice', () => {
    const questions = buildQuestions(ENTRIES, 'de-en', 7, seeded(5));
    const prompts = questions.map((q) => q.prompt.toLowerCase());

    expect(new Set(prompts).size).toBe(prompts.length);
  });

  it('returns fewer questions when there are fewer words than requested', () => {
    expect(buildQuestions(ENTRIES.slice(0, 4), 'en-de', 10, seeded(6))).toHaveLength(4);
  });

  it('checks answers case-insensitively', () => {
    const [question] = buildQuestions(ENTRIES, 'en-de', 1, seeded(7));

    expect(isCorrect(question, question.acceptable[0].toUpperCase())).toBe(true);
  });
});
