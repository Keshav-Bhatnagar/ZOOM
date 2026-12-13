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
  topics: string[];
  keyDetails: string[];
}

export interface MeetingSummaryContext {
  title?: string;
  meetingCode?: string;
  durationLabel?: string;
  participants?: string[];
  notesText?: string;
  chatMessages?: { sender: string; text: string }[];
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

const STOP_WORDS = new Set([
  "the", "a", "an", "is", "am", "are", "was", "were", "be", "been", "being",
  "to", "of", "in", "on", "at", "for", "with", "by", "from", "as", "it",
  "this", "that", "these", "those", "we", "you", "they", "he", "she", "i",
  "my", "our", "your", "their", "me", "us", "do", "does", "did", "have",
  "has", "had", "can", "could", "should", "would", "may", "might", "and",
  "or", "but", "if", "so", "than", "then", "very", "just", "now", "here",
  "there", "hello", "hi", "hey", "ok", "okay", "yes", "yeah", "no", "not",
  "please", "thanks", "thank", "hai", "hain", "ho", "tha", "the", "ka",
  "ki", "ke", "ko", "se", "me", "mein", "par", "pe", "aur", "kya", "aap",
  "aapka", "hum", "tum", "ye", "vo", "kar", "rahe", "raha", "rahi", "bhi",
  "hi", "toh", "ji", "achcha", "accha", "naam", "mean", "what", "why", "how",
]);

function extractContentTokens(clause: string): string[] {
  return clause
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097f\s]/gi, " ")
    .split(/\s+/)
    .filter((tok) => tok.length >= 2 && !STOP_WORDS.has(tok));
}

function isNearDuplicate(candidate: string, existing: string[]): boolean {
  const normCandidate = candidate.toLowerCase();
  return existing.some((item) => stringSimilarity(normCandidate, item.toLowerCase()) >= 0.78);
}

/**
 * Extract structured Decisions, Action Items, Questions/Blockers, Topics,
 * Key Details (numbers/timelines), and an extractive AI Summary ranked by
 * TF keyword importance + intent signals.
 */
export function extractMeetingTakeaways(
  entries: TranscriptEntry[]
): MeetingTakeaways {
  const decisions: TakeawayItem[] = [];
  const actions: TakeawayItem[] = [];
  const questions: TakeawayItem[] = [];
  const keyDetails: string[] = [];
  const seenClauses: string[] = [];
  const wordFreq = new Map<string, number>();

  interface ScoredCandidate {
    owner: string;
    text: string;
    intentBoost: number;
    contentTokens: string[];
    hasNumberOrTime: boolean;
  }
  const candidates: ScoredCandidate[] = [];

  for (const entry of entries) {
    const clauses = splitClauses(entry.text);
    for (const clause of clauses) {
      if (isNearDuplicate(clause, seenClauses)) continue;
      seenClauses.push(clause);

      const rawTokens = clause
        .toLowerCase()
        .replace(/[^a-z0-9\u0900-\u097f\s?]/gi, " ")
        .split(/\s+/)
        .filter(Boolean);
      const contentTokens = extractContentTokens(clause);
      for (const tok of contentTokens) {
        if (!/^\d+$/.test(tok)) {
          wordFreq.set(tok, (wordFreq.get(tok) ?? 0) + 1);
        }
      }

      const isQuestion = clause.includes("?") || matchesKeywordTier(rawTokens, QUESTION_KEYWORDS);
      const isDecision = matchesKeywordTier(rawTokens, DECISION_KEYWORDS);
      const isAction = matchesKeywordTier(rawTokens, ACTION_KEYWORDS);
      const hasNumberOrTime = /\b\d+(?:\s*(?:am|pm|hrs?|hours?|mins?|minutes?|days?|weeks?|%|rs|inr|\$))?\b/i.test(clause);

      let intentBoost = 0;
      if (isDecision) {
        decisions.push({ owner: entry.sender, text: clause });
        intentBoost = 4;
      } else if (isAction) {
        actions.push({ owner: entry.sender, text: clause });
        intentBoost = 3;
      } else if (isQuestion) {
        questions.push({ owner: entry.sender, text: clause });
        intentBoost = 2;
      }

      if (hasNumberOrTime && contentTokens.length >= 2) {
        const line = `${entry.sender}: ${clause}`;
        if (!isNearDuplicate(line, keyDetails)) {
          keyDetails.push(line);
        }
      }

      // Skip low-information greetings/chatter from executive summary unless intent-bearing
      if (intentBoost > 0 || contentTokens.length >= 3) {
        candidates.push({
          owner: entry.sender,
          text: clause,
          intentBoost,
          contentTokens,
          hasNumberOrTime,
        });
      }
    }
  }

  const topics = Array.from(wordFreq.entries())
    .filter(([word]) => word.length >= 3)
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, 6)
    .map(([word]) => word);

  const scored = candidates
    .map((cand) => {
      const tfScore = cand.contentTokens.reduce(
        (sum, tok) => sum + (wordFreq.get(tok) ?? 1),
        0
      );
      const score =
        tfScore +
        cand.intentBoost * 2 +
        (cand.hasNumberOrTime ? 3 : 0) +
        Math.min(4, cand.contentTokens.length * 0.5);
      return { ...cand, score };
    })
    .sort((a, b) => b.score - a.score);

  const summary: string[] = [];
  for (const item of scored) {
    if (summary.length >= 5) break;
    const formatted = `${item.owner}: ${item.text}`;
    if (!isNearDuplicate(formatted, summary)) {
      summary.push(formatted);
    }
  }

  return { decisions, actions, questions, summary, topics, keyDetails };
}

export function formatTakeawaysText(
  takeaways: MeetingTakeaways,
  entries: TranscriptEntry[],
  context: MeetingSummaryContext = {}
): string {
  const sections: string[] = [];
  const exportedAt = new Date().toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });

  if (context.title || context.meetingCode || context.participants?.length) {
    sections.push("=== AI MEETING SUMMARY ===");
    if (context.title) sections.push(`Meeting: ${context.title}`);
    if (context.meetingCode) sections.push(`Meeting ID: ${context.meetingCode}`);
    sections.push(`Generated: ${exportedAt}`);
    if (context.durationLabel) sections.push(`Duration: ${context.durationLabel}`);
    if (context.participants?.length) {
      sections.push(`Participants (${context.participants.length}): ${context.participants.join(", ")}`);
    }
    if (takeaways.topics.length) {
      sections.push(`Key Topics: ${takeaways.topics.join(" · ")}`);
    }
  } else {
    sections.push("=== MEETING TAKEAWAYS ===");
    if (takeaways.topics.length) {
      sections.push(`Key Topics: ${takeaways.topics.join(" · ")}`);
    }
  }

  if (takeaways.summary.length) {
    sections.push(
      "\nExecutive Summary (Essential Takeaways):",
      ...takeaways.summary.map((s) => `- ${s}`)
    );
  }
  if (takeaways.decisions.length) {
    sections.push(
      "\nDecisions Made:",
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
      "\nOpen Questions & Blockers:",
      ...takeaways.questions.map((q) => `- [${q.owner}] ${q.text}`)
    );
  }
  if (takeaways.keyDetails.length) {
    sections.push(
      "\nKey Numbers, Dates & Commitments:",
      ...takeaways.keyDetails.map((k) => `- ${k}`)
    );
  }
  if (context.chatMessages?.length) {
    sections.push(
      "\nIn-Meeting Chat Highlights:",
      ...context.chatMessages.slice(-15).map((m) => `- ${m.sender}: ${m.text}`)
    );
  }
  if (context.notesText?.trim()) {
    sections.push("\nPersonal Meeting Notes:", context.notesText.trim());
  }
  if (entries.length && !context.meetingCode) {
    sections.push(
      "\n=== TRANSCRIPT ===",
      ...entries.map((e) => `[${e.timestamp}] ${e.sender}: ${e.text}`)
    );
  }

  return sections.join("\n");
}
