// Gemini call that reads one upload: a syllabus, or class material to file. Deno only (reads env, uses fetch).
const RULES = `Rules:
- Never invent anything. If a value is not in the document, use null.
- Dates are YYYY-MM-DD. If a date has no year, use the term's year or the current school year.
- "text" is a faithful plain-text transcription of the document's words (no commentary), up to about 8,000 words.`;

function prompt(classes: { code: string | null; name: string }[]): string {
  const list = classes.length ? classes.map((c) => `- ${[c.code, c.name].filter(Boolean).join(': ')}`).join('\n') : '- (none yet)';
  return `You read college course documents for one student and return JSON only.

The student's classes:
${list}

First decide the kind:
- "syllabus": a course syllabus (lists a course with its schedule, grading or policies).
- "material": anything else for a class (lecture slides, notes, an assignment sheet, a study guide, an exam, an announcement or email).

Return exactly:
{
  "kind": "syllabus" | "material",
  "text": string,
  "syllabus": null | {
    "term": { "name": string|null, "startsOn": "YYYY-MM-DD"|null, "endsOn": "YYYY-MM-DD"|null },
    "course": { "code": string|null, "name": string, "meeting": string|null,
                "professor": { "name": string|null, "email": string|null, "office": string|null, "officeHours": string|null } },
    "categories": [ { "name": string, "weight": number } ],
    "items": [ { "title": string, "type": "exam"|"paper"|"assignment"|"quiz"|"project"|"reading"|"other",
                 "dueOn": "YYYY-MM-DD"|null, "week": number|null, "weight": number|null, "uncertain": boolean } ],
    "policies": [ { "kind": "late"|"drops"|"attendance"|"ai"|"grading"|"other", "text": string } ]
  },
  "material": null | {
    "docType": "lecture"|"notes"|"assignment"|"study_guide"|"exam"|"announcement"|"other",
    "title": string,
    "date": "YYYY-MM-DD"|null,
    "topics": [string],
    "classHint": { "code": string|null, "name": string|null } | null,
    "dateChanges": [ { "itemTitle": string, "newDate": "YYYY-MM-DD" } ]
  }
}

${RULES}
- Syllabus: every graded or dated item goes in "items". Weights are percents of the final grade (25 means 25%); if a category is split evenly across items, divide it. If an item only says a week ("Week 11"), set week and leave dueOn null. Set "uncertain": true for TBA, "around", "tentative" or conflicting dates. Policies are one short plain sentence each.
- Material: "title" is a short clear name a student would recognize ("Lecture 7: Federalism", "Problem set 6"). "topics" are up to 8 short subject phrases. "classHint" is the class it belongs to: copy the code or name exactly from the student's class list when it clearly matches; otherwise give what the document itself says, or null. "dateChanges" lists only explicit announcements that a graded item's date moved ("the midterm is now April 2"), with the item named as the student's syllabus would name it.
Today's date is ${new Date().toISOString().slice(0, 10)}.`;
}

export type Part = { mime: string; base64: string } | { text: string };
export type ExtractInput = { parts: Part[] };

export async function extractDocument(input: ExtractInput, classes: { code: string | null; name: string }[]): Promise<unknown> {
  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) throw new Error('no_api_key');
  const model = Deno.env.get('GEMINI_MODEL') ?? 'gemini-3.5-flash';
  const docs = input.parts.map((p) => ('text' in p ? { text: p.text } : { inline_data: { mime_type: p.mime, data: p.base64 } }));
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt(classes) }, ...docs] }],
      generationConfig: { temperature: 0, responseMimeType: 'application/json' },
    }),
  });
  if (!res.ok) throw new Error(`ai_error ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const json = await res.json();
  const text = json?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? '';
  return JSON.parse(text);
}

const ORGANIZE_PROMPT = `You reorganize one student's class notes and return JSON only.

The note arrives as pages (photos or a PDF, page 1 first) or as plain text (all page 1).
Return exactly:
{ "title": string, "sections": [ { "heading": string, "lines": [ { "text": string, "depth": 0|1|2|3 } ], "pages": [number] } ] }

Rules:
- Use only what is in the note. Never add facts, examples or explanations that are not written there.
- Group related points under clear headings, in a sensible teaching order. Merge repeats.
- Lines are short phrases, not paragraphs. Nest each point under the point that leads into it (depth 0 to 3).
- "pages" lists the page numbers each section's content came from.
- Anything you cannot read becomes the exact text "[couldn't read]". Keep the student's own terms, names, numbers and formulas exactly.
- "title" is the note's overall topic in a few words.`;

async function callGemini(parts: unknown[]): Promise<unknown> {
  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) throw new Error('no_api_key');
  const model = Deno.env.get('GEMINI_MODEL') ?? 'gemini-3.5-flash';
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { temperature: 0, responseMimeType: 'application/json' } }),
  });
  if (!res.ok) throw new Error(`ai_error ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const json = await res.json();
  const text = json?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? '';
  return JSON.parse(text);
}

export async function organizeNote(input: ExtractInput): Promise<unknown> {
  const docs = input.parts.flatMap((p, i) => ('text' in p ? [{ text: p.text }] : [{ text: `Page ${i + 1}:` }, { inline_data: { mime_type: p.mime, data: p.base64 } }]));
  return callGemini([{ text: ORGANIZE_PROMPT }, ...docs]);
}
