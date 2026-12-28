// Real-AI check, kept for reuse. Deploy as a temporary function with a table ai_check(part text primary key, started timestamptz, result jsonb), read the results, then retire both.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { geminiJson, LITE } from '../_shared/aiCall.ts';
import { buildEvidence, type Passage } from '../_shared/ask.ts';
import { answerQuestion, writePractice } from '../_shared/grounded.ts';
import { extractDocument } from '../_shared/gemini.ts';
const CLOSES = Date.parse('2026-12-23T23:12:31Z');
const PARTS = ['0', '1', '2', 'scan', 'practice'];
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
// Temporary: fixed questions on an invented class. No student data, no input from the caller except which part to run.
const P = (n: number, page: number, title: string, file: string, content: string): Passage => ({ passage_id: 'p' + n, file_id: file, title, page, content });
const S = 'PLS 2010 syllabus', L = 'Lecture 7: Federalism';
const pages = [
  P(1, 1, S, 'f1', 'PLS 2010: Introduction to American Government. Instructor: Dr. Elena Park, epark@example.edu. Office hours are Tuesday and Thursday from 2:00 to 3:30 pm in Building 5, Room 212.'),
  P(2, 2, S, 'f1', 'Attendance is expected. You may miss up to three classes without penalty. Each absence after the third lowers your final grade by 2%. Excused absences do not count toward this limit.'),
  P(3, 2, S, 'f1', 'Late papers lose 10% per day and are not accepted after five days. Quizzes cannot be made up. Your lowest quiz score is dropped.'),
  P(4, 3, S, 'f1', 'Students may not use AI tools such as ChatGPT to write any part of an assignment. Using AI to check grammar is allowed only with a note saying so.'),
  P(5, 4, L, 'f2', 'Federalism divides power between the national government and the states. The Tenth Amendment reserves powers not given to the national government to the states or the people.'),
  P(6, 5, L, 'f2', 'In McCulloch v. Maryland (1819), the Court held that Congress could create a national bank and that states could not tax it. Chief Justice John Marshall wrote the opinion.'),
  P(7, 6, L, 'f2', 'Dual federalism is often compared to a layer cake because each level of government has its own separate responsibilities. Cooperative federalism is compared to a marble cake because the levels share responsibilities.'),
];
const cls = [{ id: 'c1', code: 'PLS 2010', name: 'Introduction to American Government' }];
const item = (title: string, type: string, d: string | null, weight: number | null, nc = false) => ({ class_id: 'c1', title, type, due_at: d ? d + 'T12:00:00Z' : null, weight, needs_confirmation: nc, source_file_id: 'f1' });
const items = [item('Midterm exam', 'exam', '2027-03-10', 25), item('Reading response 4', 'assignment', '2027-02-23', 2), item('Final exam', 'exam', '2027-05-17', 30), item('Research paper', 'paper', null, 20, true)];
const ev = buildEvidence(pages, [], cls, items, [{ class_id: 'c1', name: 'Quizzes', weight: 15 }]);
const Q: [string, string, string[]?][] = [
  ['yes', 'When is my final and how much is it worth?'], ['yes', 'Can I turn my paper in 3 days late?'], ['yes', 'how many classes can i miss'], ['yes', 'can i use chatgpt for my paper'],
  ['no', 'What time does the final exam start?'], ['no', 'Who won the 1824 election?'], ['no', 'What is the capital of California?'],
  ['yes', 'What did McCulloch v. Maryland decide?'], ['yes', 'whats the difference between dual and cooperative federalism'], ['yes', 'and the midterm?', ['When is my final?']], ['yes', 'when is the research paper due'],
  ['no', 'Does the professor curve grades?'], ['no', 'Explain the Commerce Clause'], ['no', 'What year was Marshall born?'],
];
const SYL = 'STA 1200 Statistics, Spring 2027 (January 21 to May 14, 2027)\nInstructor: Dr. Omar Reyes, oreyes@example.edu\nMeets Monday and Wednesday 10:00 to 11:15\nGrading: Homework 30%, Midterm 30%, Final 40%\nHomework 1 due February 3\nHomework 2 due February 24\nHomework 3 due April 7\nMidterm exam March 17\nFinal exam May 12\nProject proposal: Week 9 (date to be announced)\nLate homework is not accepted.';
Deno.serve(async (req) => {
  const u = new URL(req.url);
  const part = u.searchParams.get('p') ?? '';
  if (Date.now() > CLOSES || !PARTS.includes(part)) return new Response('gone', { status: 404 });
  // Each part runs once, so nobody can use this to spend the free requests
  const { error: ran } = await db.from('ai_check').insert({ part });
  if (ran) return Response.json({ note: 'already ran' });
  const save = async (result: unknown) => { await db.from('ai_check').update({ result }).eq('part', part); return Response.json({ note: 'saved' }); };
  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) return save({ error: 'no key' });
  const used: string[] = [];
  const ai = (prompt: string) => { used.push(prompt.startsWith('You check') ? 'check' : 'write'); return geminiJson([{ text: prompt }], key, { preferred: LITE }); };
  const t0 = Date.now();
  try {
    if (part === 'scan') return save({ ms: 0, scan: ((r: any) => ({ kind: r.kind, items: r.syllabus?.items, categories: r.syllabus?.categories, policies: r.syllabus?.policies, course: r.syllabus?.course?.code, textStart: String(r.text).slice(0, 60) }))(await extractDocument({ parts: [{ text: SYL }] }, [])), took: Date.now() - t0 });
    if (part === 'practice') return save({ practice: await writePractice('Federalism', 5, ev, ai), took: Date.now() - t0 });
    const n = Number(part) * 5;
    const out = [];
    for (const [want, q, earlier] of Q.slice(n, n + 5)) {
      const s = Date.now();
      const raw: unknown[] = [];
      const a = await answerQuestion(q, ev, async (p) => { const r = await ai(p); raw.push(r); return r; }, { today: '2027-02-22', earlier });
      out.push({ want, q, status: a.status, removed: a.removed, ms: Date.now() - s, says: a.status === 'answered' ? a.claims.map((c) => `${c.text} [${c.cites.map((x) => `${x.title} p${x.page}`)}]`) : [], raw: a.removed ? raw : undefined });
    }
    return save({ out, calls: used.length });
  } catch (e) { return save({ error: String(e).slice(0, 400), took: Date.now() - t0 }); }
});
