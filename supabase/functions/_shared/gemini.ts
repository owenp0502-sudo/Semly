// Gemini call for syllabus extraction. Deno only (reads env, uses fetch).
const PROMPT = `You read college course documents and return JSON only.

Decide if the document is a course syllabus (it lists a course and its schedule, grading or policies).
Return exactly this shape:
{
  "isSyllabus": boolean,
  "term": { "name": string|null, "startsOn": "YYYY-MM-DD"|null, "endsOn": "YYYY-MM-DD"|null },
  "course": { "code": string|null, "name": string, "meeting": string|null,
              "professor": { "name": string|null, "email": string|null, "office": string|null, "officeHours": string|null } },
  "categories": [ { "name": string, "weight": number } ],
  "items": [ { "title": string, "type": "exam"|"paper"|"assignment"|"quiz"|"project"|"reading"|"other",
               "dueOn": "YYYY-MM-DD"|null, "week": number|null, "weight": number|null, "uncertain": boolean } ],
  "policies": [ { "kind": "late"|"drops"|"attendance"|"ai"|"grading"|"other", "text": string } ]
}

Rules:
- Never invent anything. If a value is not in the document, use null.
- Every graded or dated item goes in "items": exams, papers, assignments, quizzes, projects, and readings that have a due date.
- Weights are percents of the final grade (25 means 25%). An item's weight is its share of the final grade; if a category is split evenly across items, divide it.
- If a date has no year, use the term's year. If an item only says a week ("Week 11"), set week and leave dueOn null.
- Set "uncertain": true for anything you are not sure about (TBA, "around", "tentative", conflicting dates).
- Policies: one short plain sentence each, in the syllabus's meaning, for late work, dropped scores, attendance, AI use, and other rules a student must know.
Today's date is ${new Date().toISOString().slice(0, 10)}.`;

export type Part = { mime: string; base64: string } | { text: string };
export type ExtractInput = { parts: Part[] };

export async function extractSyllabus(input: ExtractInput): Promise<unknown> {
  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) throw new Error('no_api_key');
  const model = Deno.env.get('GEMINI_MODEL') ?? 'gemini-3.5-flash';
  const docs = input.parts.map((p) => ('text' in p ? { text: p.text } : { inline_data: { mime_type: p.mime, data: p.base64 } }));
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: PROMPT }, ...docs] }],
      generationConfig: { temperature: 0, responseMimeType: 'application/json' },
    }),
  });
  if (!res.ok) throw new Error(`ai_error ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const json = await res.json();
  const text = json?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? '';
  return JSON.parse(text);
}
