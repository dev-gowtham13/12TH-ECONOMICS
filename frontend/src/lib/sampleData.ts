import type { Chapter, Question } from '../types';

// Shown ONLY when Supabase .env keys are not configured yet,
// so the app can be previewed cleanly before connecting live data.
export const SAMPLE_CHAPTERS: Chapter[] = [
  {
    id: 'sample-ch-1',
    chapter_no: 1,
    title_ta: 'பேரியல் பொருளியல் ஓர் அறிமுகம்',
  },
];

export const SAMPLE_QUESTIONS: Question[] = [
  {
    id: 'sample-q-1m-1',
    chapter_id: 'sample-ch-1',
    mark_type: '1m',
    question_ta: 'பொருளியலின் கிளைகளாவன எவை?',
    options_ta: [
      'செல்வமும் நலமும்',
      'உற்பத்தியும் நுகர்வும்',
      'தேவையும் அளிப்பும்',
      'நுண்ணியல் மற்றும் பேரியல்',
    ],
    correct_option: 3,
    answer_ta: '**நுண்ணியல் மற்றும் பேரியல்** பொருளியல்',
    is_important: true,
    sort_order: 1,
  },
  {
    id: 'sample-q-1m-2',
    chapter_id: 'sample-ch-1',
    mark_type: '1m',
    question_ta: '‘பேரியல் பொருளியல்’ என்ற சொல்லை அறிமுகப்படுத்தியவர் யார்?',
    options_ta: [
      'ஆடம் ஸ்மித்',
      'ரக்னர் ஃபிரிஷ்',
      'ஜே.எம். கீன்ஸ்',
      'ஆல்பிரட் மார்ஷல்',
    ],
    correct_option: 1,
    answer_ta: '**ரக்னர் ஃபிரிஷ்** (1933)',
    is_important: true,
    sort_order: 2,
  },
  {
    id: 'sample-q-2m-1',
    chapter_id: 'sample-ch-1',
    mark_type: '2m',
    question_ta: 'பேரியல் பொருளியலின் பொருள் தருக.',
    options_ta: null,
    correct_option: null,
    answer_ta:
      'பொருளாதாரத்தை **முழுமையாகப்** படிக்கும் பிரிவு பேரியல் பொருளியல் ஆகும்.\n**நாட்டு வருமானம், வேலைவாய்ப்பு, பணவீக்கம்** போன்றவற்றை இது ஆராய்கிறது.',
    is_important: true,
    sort_order: 1,
  },
  {
    id: 'sample-q-5m-1',
    chapter_id: 'sample-ch-1',
    mark_type: '5m',
    question_ta: 'பேரியல் பொருளியலின் முக்கியத்துவத்தை விளக்குக.',
    options_ta: null,
    correct_option: null,
    answer_ta:
      'ஒரு நாட்டின் **பொருளாதாரச் செயல்பாடுகளை** முழுமையாகப் புரிந்து கொள்ள உதவுகிறது.\n**பணவீக்கம், வேலையின்மை** போன்ற பிரச்சினைகளுக்கான காரணங்களைக் கண்டறியலாம்.\nஅரசின் **பொருளாதாரக் கொள்கைகளை** உருவாக்க வழிகாட்டுகிறது.\n**நாட்டு வருமானம்** மற்றும் வளர்ச்சி விகிதத்தைக் கணக்கிட உதவுகிறது.\nஎதிர்காலப் **பொருளாதார முன்னறிவிப்பு** செய்யப் பயன்படுகிறது.',
    is_important: true,
    sort_order: 1,
  },
];
