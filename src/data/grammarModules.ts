import { GRAMMAR_MODULES_PART_1 } from './grammarModulesPart1';
import { GRAMMAR_MODULES_PART_2 } from './grammarModulesPart2';
import { GrammarModule } from '../types/learning';

export const GRAMMAR_MODULES: GrammarModule[] = [
  ...GRAMMAR_MODULES_PART_1,
  ...GRAMMAR_MODULES_PART_2,
];
