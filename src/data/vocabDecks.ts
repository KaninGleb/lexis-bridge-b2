import { VOCAB_DECKS } from './vocabDecksMeta';
import { VOCAB_CARDS_PART_1 } from './vocabDecksPart1';
import { VOCAB_CARDS_PART_2 } from './vocabDecksPart2';
import { FlashcardItem } from '../types/learning';

export { VOCAB_DECKS };

export const ALL_FLASHCARDS: FlashcardItem[] = [
  ...VOCAB_CARDS_PART_1,
  ...VOCAB_CARDS_PART_2,
];
