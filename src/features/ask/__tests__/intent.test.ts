import { intentOf } from '../intent';

test.each(['what can you do for me ?', 'What can you do?', 'how do you work', 'help', 'hi', 'thanks!', 'who are you', 'what can i ask you', 'can you help me', 'how does this work?', 'what can sem do'])('"%s" is about Sem', (q) => {
  expect(intentOf(q)).toEqual({ kind: 'about' });
});

test.each(['what should i do today', 'What should I work on first?', 'what do i do next', 'plan my week', 'what’s next?', 'which class should I study tonight'])('"%s" is a plan', (q) => {
  expect(intentOf(q)).toEqual({ kind: 'plan' });
});

test('quizzing keeps the topic', () => {
  expect(intentOf('quiz me on federalism')).toEqual({ kind: 'practice', topic: 'federalism' });
  expect(intentOf('make me practice questions about the Tenth Amendment')).toEqual({ kind: 'practice', topic: 'Tenth Amendment' });
  expect(intentOf('quiz me')).toEqual({ kind: 'practice', topic: null });
  expect(intentOf('test me for the midterm')).toEqual({ kind: 'practice', topic: null });
});

test('news about a date goes to the calendar', () => {
  expect(intentOf('the midterm got moved to friday')).toEqual({ kind: 'news' });
  expect(intentOf('professor cancelled quiz 3')).toEqual({ kind: 'news' });
});

test.each([
  'when is my final', 'what do i do if i miss class', 'what should I study for the midterm', 'was the quiz cancelled?', 'when is the practice exam', 'is there a practice quiz',
  'what do you know about federalism', 'what does McCulloch v. Maryland say', 'can i turn homework in late', 'what happens when a bill is moved to the senate', 'how does federalism work', 'explain dual federalism',
])('"%s" goes to the files', (q) => {
  expect(intentOf(q)).toBeNull();
});
