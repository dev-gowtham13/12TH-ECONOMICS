import type { Question } from '../types';
import { PDF_CHAPTERS } from './chapters';
import { LESSONS_1_TO_2 } from './lessons1to2';
import { LESSONS_3_TO_4 } from './lessons3to4';
import { LESSONS_5_TO_6 } from './lessons5to6';
import { LESSONS_7_TO_8 } from './lessons7to8';
import { LESSONS_9_TO_10 } from './lessons9to10';
import { LESSONS_11_TO_12 } from './lessons11to12';

export { PDF_CHAPTERS };

export const PDF_QUESTIONS: Question[] = [
  ...LESSONS_1_TO_2,
  ...LESSONS_3_TO_4,
  ...LESSONS_5_TO_6,
  ...LESSONS_7_TO_8,
  ...LESSONS_9_TO_10,
  ...LESSONS_11_TO_12,
];
