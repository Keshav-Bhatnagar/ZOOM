/**
 * Client-side multilingual NLP normalization & meeting takeaway extraction.
 * Processes browser Web Speech API transcripts locally with zero external API calls.
 */

export interface TranscriptEntry {
  id: string;
  sender: string;
  rawText: string;
  text: string;
  timestamp: string;
  lang: string;
}

export interface TakeawayItem {
  owner: string;
  text: string;
}

export interface MeetingTakeaways {
  decisions: TakeawayItem[];
  actions: TakeawayItem[];
  questions: TakeawayItem[];
  summary: string[];
}

const DEVANAGARI_DIGITS: Record<string, string> = {
  "०": "0",
  "१": "1",
  "२": "2",
  "३": "3",
  "४": "4",
  "५": "5",
  "६": "6",
  "७": "7",
  "८": "8",
  "९": "9",
};

const NUMBER_WORDS: Record<string, string> = {
  // English
  zero: "0",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  ten: "10",
  eleven: "11",
  twelve: "12",
  fifteen: "15",
  twenty: "20",
  thirty: "30",
  forty: "40",
  fifty: "50",
  hundred: "100",
  // Hindi Devanagari
  "एक": "1",
  "दो": "2",
  "तीन": "3",
  "चार": "4",
  "पांच": "5",
  "पाँच": "5",
  "छह": "6",
  "सात": "7",
  "आठ": "8",
  "नौ": "9",
  "दस": "10",
  "बीस": "20",
  // Hinglish phonetics
  ek: "1",
  teen: "3",
  chaar: "4",
  char: "4",
  paanch: "5",
  panch: "5",
  chhe: "6",
  saat: "7",
  aath: "8",
  nau: "9",
  das: "10",
  dass: "10",
  bees: "20",
};

const FILLER_REGEX =
  /\b(?:um+|uh+|er+|ah+|you know|basically|bhaiya|matlab|likho|daalo|aaj|huye)\b/gi;

const DECISION_KEYWORDS = [
  "decided",
  "decide",
  "agreed",
  "agree",
  "finalized",
  "finalize",
  "final",
  "approved",
  "approve",
  "confirmed",
  "confirm",
  "settled",
  "chosen",
  "tay",
  "done",
];

const ACTION_KEYWORDS = [
  "will",
  "need",
  "todo",
  "action",
  "assign",
  "follow",
  "send",
  "deploy",
  "fix",
  "share",
  "schedule",
  "create",
  "update",
  "review",
  "push",
  "test",
  "prepare",
  "complete",
  "finish",
  "submit",
  "check",
  "karna",
  "bhejna",
  "karega",
  "karenge",
];

const QUESTION_KEYWORDS = [
  "blocker",
  "blocked",
  "issue",
  "problem",
  "bug",
  "error",
  "pending",
  "why",
  "how",
  "when",
  "what",
  "which",
  "whether",
  "kya",
  "kab",
  "kaise",
];

function stripDevanagariMatras(input: string): string {
  return input.replace(/[\u093E-\u094C\u0902\u0903\u094D]/g, "");
}

function phoneticNormalize(token: string): string {
  return stripDevanagariMatras(token.toLowerCase())
    .replace(/ph/g, "f")
    .replace(/c(?=[aou])/g, "k")
    .replace(/z/g, "s")
    .replace(/(.)\1+/g, "$1");
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = Array.from({ length: b.length + 1 }, (_, idx) => idx);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const saved = prev[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + cost);
      diag = saved;
    }
  }
  return prev[b.length];
}

export function stringSimilarity(s1: string, s2: string): number {
  const maxLen = Math.max(s1.length, s2.length);
  if (maxLen === 0) return 1;
  return (maxLen - levenshteinDistance(s1, s2)) / maxLen;
}

function matchesKeywordTier(tokens: string[], keywords: string[]): boolean {
  for (const rawToken of tokens) {
    if (rawToken.length < 3) continue;
    const norm = phoneticNormalize(rawToken);
    for (const kw of keywords) {
      if (norm === kw) return true;
      if (kw.length >= 4 && stringSimilarity(norm, kw) >= 0.75) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Clean raw Web Speech API output: convert Devanagari digits, decouple units,
 * map multilingual number words, and remove conversational fillers.
 */
export function normalizeTranscriptText(rawText: string): string {
  let text = rawText.trim();
  if (!text) return "";

  text = text.replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] ?? ch);
  text = text.replace(/(\d)([a-zA-Z]+)/g, "$1 $2");
  text = text.replace(/([a-zA-Z]+)(\d)/g, "$1 $2");

  text = text
    .split(/\s+/)
    .map((word) => {
      const clean = word.toLowerCase().replace(/[.,!?;:]+$/g, "");
      const mapped = NUMBER_WORDS[clean];
      if (!mapped) return word;
      const punct = word.slice(clean.length);
      return `${mapped}${punct}`;
    })
    .join(" ");

  text = text.replace(FILLER_REGEX, " ").replace(/\s+/g, " ").trim();
  return text;
}

function splitClauses(normalized: string): string[] {
  return normalized
    .split(
      /\s*(?:,|;|\.|!|\band\b|\baur\b|और|\bthen\b|\bphir\b|फिर|\balso\b|\bplus\b|\+|\&)\s*/i
    )
    .map((c) => c.trim())
    .filter((c) => c.length >= 4);
}

/**
 * Extract structured Decisions, Action Items, Questions/Blockers, and Summary
 * bullets from live transcript entries using phonetic + Levenshtein matching.
 */
export function extractMeetingTakeaways(
  entries: TranscriptEntry[]
): MeetingTakeaways {
  const decisions: TakeawayItem[] = [];
  const actions: TakeawayItem[] = [];
  const questions: TakeawayItem[] = [];
  const summary: string[] = [];
  const seen = new Set<string>();

  for (const entry of entries) {
    const clauses = splitClauses(entry.text);
    for (const clause of clauses) {
      const dedupeKey = clause.toLowerCase();
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      const tokens = clause
        .toLowerCase()
        .replace(/[^a-z0-9\u0900-\u097f\s?]/gi, " ")
        .split(/\s+/)
        .filter(Boolean);

      if (clause.includes("?") || matchesKeywordTier(tokens, QUESTION_KEYWORDS)) {
        questions.push({ owner: entry.sender, text: clause });
      } else if (matchesKeywordTier(tokens, DECISION_KEYWORDS)) {
        decisions.push({ owner: entry.sender, text: clause });
      } else if (matchesKeywordTier(tokens, ACTION_KEYWORDS)) {
        actions.push({ owner: entry.sender, text: clause });
      } else if (tokens.length >= 4 && summary.length < 8) {
        summary.push(`${entry.sender}: ${clause}`);
      }
    }
  }

  return { decisions, actions, questions, summary };
}

export function formatTakeawaysText(
  takeaways: MeetingTakeaways,
  entries: TranscriptEntry[]
): string {
  const sections: string[] = ["=== MEETING TAKEAWAYS ==="];

  if (takeaways.decisions.length) {
    sections.push(
      "\nDecisions:",
      ...takeaways.decisions.map((d) => `- [${d.owner}] ${d.text}`)
    );
  }
  if (takeaways.actions.length) {
    sections.push(
      "\nAction Items:",
      ...takeaways.actions.map((a) => `- [ ] (${a.owner}) ${a.text}`)
    );
  }
  if (takeaways.questions.length) {
    sections.push(
      "\nOpen Questions / Blockers:",
      ...takeaways.questions.map((q) => `- [${q.owner}] ${q.text}`)
    );
  }
  if (takeaways.summary.length) {
    sections.push("\nKey Highlights:", ...takeaways.summary.map((s) => `- ${s}`));
  }
  if (entries.length) {
    sections.push(
      "\n=== TRANSCRIPT ===",
      ...entries.map((e) => `[${e.timestamp}] ${e.sender}: ${e.text}`)
    );
  }

  return sections.join("\n");
}
