// Routing data — extracted from Roosa's AI Tool Routing Plan
const TOOLS = {
  claude:  { id: 'claude',  name: 'Claude Pro',  short: 'Claude',  hue: 'teal',   accent: 'var(--c-teal)',   ink: 'var(--c-teal-ink)',   tag: 'CLD' },
  gpt:     { id: 'gpt',     name: 'ChatGPT Pro', short: 'GPT',     hue: 'blue',   accent: 'var(--c-blue)',   ink: 'var(--c-blue-ink)',   tag: 'GPT' },
  cursor:  { id: 'cursor',  name: 'Cursor Pro',  short: 'Cursor',  hue: 'purple', accent: 'var(--c-purple)', ink: 'var(--c-purple-ink)', tag: 'CUR' },
  either:  { id: 'either',  name: 'Either',      short: 'Either',  hue: 'amber',  accent: 'var(--c-amber)',  ink: 'var(--c-amber-ink)',  tag: '—' },
};

const CATEGORIES = [
  { id: 'arch',    title: 'Architecture & Systems Thinking', glyph: '01' },
  { id: 'writing', title: 'Writing & Career Documents',      glyph: '02' },
  { id: 'sec',     title: 'Security Analysis & Research',    glyph: '03' },
  { id: 'code',    title: 'Active Coding & Debugging',       glyph: '04' },
  { id: 'life',    title: 'General Life & Quick Tasks',      glyph: '05' },
];

const ROWS = [
  // ARCHITECTURE
  { cat: 'arch', task: 'HexStrike architecture sessions',   tool: 'claude', priority: 'High',
    why: '200K context = entire codebase in one pass. Sees diffing logic, MCP server, Villager AI all at once.',
    note: 'Paste full schema + codebase' },
  { cat: 'arch', task: 'AI-Insight-Engine design',          tool: 'claude', priority: 'High',
    why: 'RAG pipeline design, agent architecture tradeoffs, end-to-end system reasoning.',
    note: 'Think here before building' },
  { cat: 'arch', task: 'Purple Teaming thesis',             tool: 'claude', priority: 'High',
    why: 'Deep academic reasoning, methodology framing, sustained coherence across long documents.',
    note: 'Research + structure' },

  // WRITING
  { cat: 'writing', task: 'Cover letters (EN + FI)',        tool: 'claude', priority: 'High',
    why: 'Precise instruction-following, natural tone — avoids template/emoji patterns. Sounds human.',
    note: 'Bring JD + your positioning notes' },
  { cat: 'writing', task: 'CVs and LinkedIn copy',          tool: 'claude', priority: 'Medium',
    why: 'Cleaner narrative, better structured for Finnish employers.',
    note: '' },
  { cat: 'writing', task: 'README and technical docs',      tool: 'claude', priority: 'Medium',
    why: 'Sustained writing quality across long structured documents.',
    note: 'HexStrike, AI-Insight-Engine READMEs' },
  { cat: 'writing', task: 'Thesis writing / academic text', tool: 'claude', priority: 'High',
    why: 'Long-form coherence, academic register, nuanced argumentation.',
    note: '' },

  // SECURITY
  { cat: 'sec', task: 'Log / scan analysis (Lynis etc.)',   tool: 'claude', priority: 'Medium',
    why: 'Paste full output — deep contextual explanation of what it means, not just what to do.',
    note: 'Paste raw output directly' },
  { cat: 'sec', task: 'Bug bounty finding writeups',        tool: 'claude', priority: 'Medium',
    why: 'Report quality matters. Structured, accurate, professional language.',
    note: '' },
  { cat: 'sec', task: 'VeraCrypt / forensics reasoning',    tool: 'claude', priority: 'Medium',
    why: 'Technical depth + caution — explains the why behind each step.',
    note: '' },
  { cat: 'sec', task: 'Thesis research (CVE, threat intel)',tool: 'claude', priority: 'High',
    why: 'Long documents, academic sources, technical analysis in one context.',
    note: '' },

  // CODING
  { cat: 'code', task: 'Writing new code / features',       tool: 'cursor', priority: 'High',
    why: 'Built for this. Multi-file editing, codebase-aware completions, agent mode.',
    note: 'Your primary build environment' },
  { cat: 'code', task: 'Debugging terminal errors',         tool: 'cursor', priority: 'High',
    why: 'Paste error inline, fix in context. Fastest loop.',
    note: '' },
  { cat: 'code', task: 'HexStrike Python scripts',          tool: 'cursor', priority: 'High',
    why: 'For the actual coding. Use Claude for architecture first, then build here.',
    note: 'Cursor to build, Claude to design' },
  { cat: 'code', task: 'MCP server development',            tool: 'cursor', priority: 'High',
    why: 'IDE-native, MCP integration mature in Cursor.',
    note: '' },
  { cat: 'code', task: 'TypeScript / full-stack work',      tool: 'cursor', priority: 'Medium',
    why: 'Multi-file, framework-aware. Strongest here.',
    note: '' },

  // LIFE
  { cat: 'life', task: 'Quick Linux / Ubuntu fixes',        tool: 'gpt', priority: 'Low',
    why: 'Fast, accurate, history already there. No reason to switch.',
    note: 'lid sleep, keyboard, installs etc.' },
  { cat: 'life', task: 'Finnish-language tasks',            tool: 'gpt', priority: 'Low',
    why: 'Recipes, letters, study tasks in Finnish. Existing context.',
    note: '' },
  { cat: 'life', task: 'HRT / health questions',            tool: 'gpt', priority: 'Low',
    why: 'Personal history already built up there.',
    note: '' },
  { cat: 'life', task: 'Skincare / personal routines',      tool: 'gpt', priority: 'Low',
    why: 'Same — no reason to move this.',
    note: '' },
  { cat: 'life', task: 'University study help',             tool: 'gpt', priority: 'Low',
    why: 'Quick explanations, exercises, quiz prep.',
    note: 'Robotics/AI courses at UTU' },
  { cat: 'life', task: 'Email drafts / short messages',     tool: 'either', priority: 'Low',
    why: 'Both handle this equally well. Use whichever is open.',
    note: '' },
  { cat: 'life', task: 'Quick factual questions',           tool: 'either', priority: 'Low',
    why: 'No meaningful difference between the two.',
    note: '' },
];

window.TOOLS = TOOLS;
window.CATEGORIES = CATEGORIES;
window.ROWS = ROWS;
