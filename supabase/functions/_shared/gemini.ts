// Gemini call that reads one upload: a syllabus, or class material to file. Deno only (reads env, uses fetch).
const RULES = `Rules:
- Never invent anything. If a value is not in the document, use null.
- Dates are YYYY-MM-DD. If a date has no year, use the term's year or the current school year.
- "text" is a faithful plain-text transcription of the document's words exactly as written (no commentary, no fixes), up to about 8,000 words. Start each page with its own line "[[page N]]", page 1 first.`;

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

const STUDY_PROMPT = `You turn one student's class note into a study guide and return JSON only.

You get sources, each labeled with a letter. Source A is the student's note. Sources B and C (if present) are the student's own files from the same class (lecture slides, other notes). Each source arrives as pages ("A page 1", "A page 2", ...) as images or text.

Return exactly:
{
  "title": string,
  "summary": [ { "text": string, "ref": Ref } ],
  "sections": [ { "heading": string, "blocks": [Block] } ]
}
Ref = { "source": "A"|"B"|"C", "page": number, "quote": string }
Block is one of:
  { "type": "point", "text": string, "depth": 0|1|2|3, "ref": Ref }
  { "type": "term", "term": string, "definition": string, "ref": Ref }
  { "type": "example", "text": string, "ref": Ref }
  { "type": "figure", "caption": string, "box": [ymin, xmin, ymax, xmax], "ref": Ref }
  { "type": "table", "columns": [string], "rows": [ { "cells": [string], "ref": Ref } ] }
  { "type": "steps", "items": [ { "text": string, "ref": Ref } ] }

Evidence rules (every piece is checked by a program; anything that fails is deleted):
- Every piece needs a ref. "quote" is copied word for word from that source page, at least 3 words (or the whole line if shorter), the full line or sentence the piece comes from.
- The piece's own words must restate its quote: use the quote's words, numbers and names. Never add a fact, number, name, example or explanation that is not in the quote. Expanding an abbreviation is fine; adding meaning is not.
- Never use general knowledge. If a source does not say it, leave it out.
- Source A decides the topic. Use B and C only for points, examples, terms or figures about what A covers.

What to build:
- "summary": 1 to 3 short lines on what the note covers, each backed by a quote.
- Sections in a sensible teaching order with clear headings; merge repeats; points are short phrases, nested under the point that leads into them.
- "term" when a source defines a word. "example" when a source gives one. "steps" when a source lists a process in order. "table" when a source compares things side by side.
- "figure" only for a real drawing, diagram, chart or labeled picture on an image page: "box" frames it on a 0-1000 scale of that page (top, left, bottom, right), and the quote is a label or caption printed in it. Never describe a figure you cannot see.
- "title" is the note's topic in a few words.`;

/** paged: one part per page; otherwise a single document (a PDF or text) whose own pages count from 1. */
export type StudySourceInput = { key: string; title: string; parts: Part[]; paged: boolean };

export async function organizeStudyNote(sources: StudySourceInput[]): Promise<unknown> {
  const parts: unknown[] = [{ text: STUDY_PROMPT }];
  for (const s of sources) {
    parts.push({ text: `Source ${s.key}${s.key === 'A' ? ' (the note)' : ''}: "${s.title}"` });
    s.parts.forEach((p, i) => {
      parts.push({ text: s.paged ? `${s.key} page ${i + 1}:` : `${s.key} (whole document; its pages count from 1, and "[[page N]]" marks start pages):` });
      parts.push('text' in p ? { text: p.text } : { inline_data: { mime_type: p.mime, data: p.base64 } });
    });
  }
  return callGemini(parts);
}
