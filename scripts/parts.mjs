// CELPIP Listening Part 1~6 구성
export const PARTS = [
  { part: 1, name: 'Listening to Problem Solving', sections: [3, 3, 2], speakers: 2, words: '150-220 per section',
    brief: 'An everyday problem-solving conversation between one man and one woman (e.g. a customer and a service worker). It has 3 consecutive sections that continue the same story.' },
  { part: 2, name: 'Listening to a Daily Life Conversation', sections: [5], speakers: 2, words: '260-320',
    brief: 'A casual daily-life conversation between one man and one woman (friends, family or coworkers).' },
  { part: 3, name: 'Listening for Information', sections: [6], speakers: 2, words: '330-400',
    brief: 'An information-seeking conversation between one man and one woman, where one person is knowledgeable and gives detailed facts.' },
  { part: 4, name: 'Listening to a News Item', sections: [5], speakers: 1, words: '220-260', minutes: 3,
    format: 'Each "question" is an INCOMPLETE statement that the test-taker finishes from a drop-down menu, e.g. "The new library was funded by" (no question mark, no blank, no final punctuation). Each option completes that sentence: it starts in lowercase unless a proper noun, and ends with a period.',
    brief: 'A Canadian local news report read by a single anchor. Use fictional people, places and organizations.' },
  { part: 5, name: 'Listening to a Discussion', sections: [8], speakers: 3, words: '320-400', minutes: 4,
    format: 'Each "question" is a direct question answered from a drop-down menu. Refer to people by role or description when natural.',
    brief: 'A workplace or community discussion among exactly three people with differing opinions. Organize the talk in 3-4 long stretches where only two of the three speak in each stretch.' },
  { part: 6, name: 'Listening for Viewpoints', sections: [6], speakers: 1, words: '430-500', minutes: 5,
    format: 'Each "question" is answered from a drop-down menu: mostly direct questions, optionally one statement ending with a colon.',
    brief: 'A single speaker reporting on a debated topic, presenting at least two opposing viewpoints with reasons and nuances. Use fictional groups and people.' },
];
