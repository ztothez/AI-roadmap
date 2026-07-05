// Wizard, Insights, Plan, Settings views
const { useState: useStateV2, useMemo: useMemoV2, useRef: useRefV2 } = React;

/* ============= WIZARD ============= */
function Wizard() {
  const tools = window.TOOLS;
  const rows = window.ROWS;
  const cats = window.CATEGORIES;
  const [input, setInput] = useStateV2('');
  const [loading, setLoading] = useStateV2(false);
  const [result, setResult] = useStateV2(null);
  const [error, setError] = useStateV2(null);

  const examples = [
    'Writing a cover letter in Finnish for a SOC analyst role',
    'Debug a Python error in my MCP server',
    'Design a RAG pipeline for AI-Insight-Engine',
    'Quick Linux fix — laptop won\'t sleep on lid close',
    'Write the methodology chapter of my thesis',
    'Refactor a TypeScript component across multiple files',
  ];

  async function ask(text) {
    if (!text.trim()) return;
    setLoading(true); setError(null); setResult(null);
    const corpus = rows.map(r => `- "${r.task}" → ${tools[r.tool].name} (${r.priority}). Why: ${r.why}`).join('\n');
    const prompt = `You are Roosa's personal AI Routing Assistant. Decide which tool to recommend for the task below, drawing only on these routing rules:

${corpus}

User's task: "${text}"

Respond with JSON ONLY in this exact shape (no prose, no code fence):
{
  "tool": "claude" | "gpt" | "cursor" | "either",
  "mode": "<tool-specific model/mode id, e.g. claude-sonnet, gpt-default, cursor-agent>",
  "mode_label": "<tool-specific model/mode name. For Claude only, use Haiku/Sonnet/Opus.>",
  "mode_reason": "<why this model or mode fits the chosen tool>",
  "category": one of: ${cats.map(c => `"${c.title}"`).join(' | ')},
  "priority": "High" | "Medium" | "Low",
  "confidence": "High" | "Medium" | "Low",
  "why": "<one tight sentence about why this tool — reference the actual reason from the rules>",
  "playbook": "<one practical sentence on how to use it for this task>",
  "closest_route": "<the closest matching task name from the routing rules>"
}`;
    try {
      const response = await fetch('/route', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, task: text, rows, categories: cats }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error || 'Route proxy failed.');
      }

      const text2 = data.text || '';
      const match = text2.match(/\{[\s\S]*\}/);
      const parsed = JSON.parse(match ? match[0] : text2);
      setResult(parsed);
    } catch (e) {
      setError('The router had trouble. Try rephrasing — or use the table directly.');
    } finally { setLoading(false); }
  }

  const tool = result && tools[result.tool];

  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-eyebrow">Section 03 · Routing Wizard</div>
          <h1 className="page-title">Tell me what <em>you're doing.</em></h1>
        </div>
        <div className="page-meta">
          <span>POWERED BY <strong>CURSOR API</strong></span>
        </div>
      </div>

      <div className="wizard">
        <div className="wiz-input-card">
          <div className="panel-eyebrow">Describe the task</div>
          <textarea
            className="wiz-textarea"
            placeholder="e.g. I need to write a cover letter in Finnish for a junior pentester role…"
            value={input}
            onChange={e => setInput(e.target.value)}
          />
          <div className="wiz-actions">
            <button className="btn" disabled={loading || !input.trim()} onClick={() => ask(input)}>
              {loading ? <span className="thinking"><span className="blip"/><span className="blip"/><span className="blip"/> ROUTING</span> : <><Icon name="spark" size={12}/> Route this task</>}
            </button>
            <button className="btn" data-variant="ghost" onClick={() => { setInput(''); setResult(null); setError(null); }}>Clear</button>
          </div>

          <div>
            <div className="panel-eyebrow" style={{ marginBottom: 8 }}>Try one of these</div>
            <div className="wiz-suggest">
              {examples.map(ex => (
                <button key={ex} onClick={() => { setInput(ex); ask(ex); }}>{ex}</button>
              ))}
            </div>
          </div>
        </div>

        <div className="wiz-result-card">
          {!result && !loading && !error && (
            <div className="wiz-empty">
              "The Router only answers when you give it something to route."
            </div>
          )}
          {loading && (
            <div className="wiz-empty">
              <span className="thinking"><span className="blip"/><span className="blip"/><span className="blip"/> Reading your task…</span>
            </div>
          )}
          {error && <div className="wiz-empty" style={{ color: 'var(--c-amber-ink)' }}>{error}</div>}
          {result && tool && (
            <>
              <div className="panel-eyebrow">Recommendation</div>
              <div className="wiz-rec-tool">
                <span className="ttag" data-tool={result.tool} style={{ fontSize: 14, padding: '5px 14px 5px 10px' }}>
                  <span className="ttag-dot" style={{ background: tool.accent, width: 10, height: 10 }} />
                  {tool.name}
                </span>
                <span className="conf">{result.confidence} confidence</span>
              </div>
              {(result.mode_label || result.model_label) && (
                <div className="wiz-model-card" data-mode={result.mode || result.model || 'default'}>
                  <div>
                    <span className="k">Use mode</span>
                    <strong>{result.mode_label || result.model_label}</strong>
                  </div>
                  <p>{result.mode_reason || result.model_reason}</p>
                </div>
              )}
              <div className="wiz-rec-why">{result.why}</div>
              <div style={{ fontSize: 13, color: 'var(--ink-2)', lineHeight: 1.55, padding: '8px 12px', background: 'var(--bg-2)', borderLeft: '2px solid var(--ink-1)' }}>
                <strong style={{ fontFamily: 'var(--f-mono)', fontSize: 10, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'var(--ink-3)', display: 'block', marginBottom: 4 }}>Playbook</strong>
                {result.playbook}
              </div>
              <div className="wiz-rec-meta">
                <div><span className="k">Category</span><span className="v">{result.category}</span></div>
                <div><span className="k">Priority</span><span className="v">{result.priority}</span></div>
                <div><span className="k">Closest route</span><span className="v" style={{ fontStyle: 'italic' }}>"{result.closest_route}"</span></div>
                <div><span className="k">Route tag</span><span className="v" style={{ fontFamily: 'var(--f-mono)', fontSize: 11 }}>{tool.tag}</span></div>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}

/* ============= INSIGHTS ============= */
function Insights() {
  const rows = window.ROWS;
  const tools = window.TOOLS;
  const cats = window.CATEGORIES;

  const total = rows.length;
  const byTool = useMemoV2(() => Object.values(tools).map(t => ({ tool: t, n: rows.filter(r => r.tool === t.id).length })), []);
  const byCat = useMemoV2(() => cats.map(c => {
    const items = rows.filter(r => r.cat === c.id);
    const dom = {};
    items.forEach(r => dom[r.tool] = (dom[r.tool] || 0) + 1);
    const top = Object.entries(dom).sort((a,b) => b[1]-a[1])[0];
    return { cat: c, n: items.length, dom: top ? tools[top[0]] : null };
  }), []);
  const byPri = ['High','Medium','Low'].map(p => ({ p, n: rows.filter(r => r.priority === p).length }));

  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-eyebrow">Section 04 · Insights</div>
          <h1 className="page-title">Where <em>your work</em> goes.</h1>
        </div>
      </div>

      <div className="split">
        <div className="panel">
          <div className="panel-head">
            <h3 className="panel-title">Distribution by tool</h3>
            <span className="panel-eyebrow">{total} routes</span>
          </div>
          <div className="bars">
            {byTool.map(b => (
              <div className="bar-row" key={b.tool.id}>
                <span className="bar-label">{b.tool.name}</span>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${(b.n/total)*100}%`, background: b.tool.accent }} />
                </div>
                <span className="bar-num">{b.n} · {Math.round(b.n/total*100)}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <h3 className="panel-title">Distribution by priority</h3>
            <span className="panel-eyebrow">Where focus sits</span>
          </div>
          <div className="bars">
            {byPri.map(b => (
              <div className="bar-row" key={b.p}>
                <span className="bar-label">{b.p}</span>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${(b.n/total)*100}%`, background: 'var(--ink-1)' }} />
                </div>
                <span className="bar-num">{b.n}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h3 className="panel-title">Per-category dominant tool</h3>
          <span className="panel-eyebrow">5 categories</span>
        </div>
        <div className="bars">
          {byCat.map(c => (
            <div className="bar-row" key={c.cat.id} style={{ gridTemplateColumns: '1fr 1fr 110px' }}>
              <span className="bar-label" style={{ fontFamily: 'var(--f-display)', fontSize: 16 }}>{c.cat.title}</span>
              <div>
                {c.dom && (
                  <span className="ttag" data-tool={c.dom.id}>
                    <span className="ttag-dot" style={{ background: c.dom.accent }} />
                    {c.dom.name}
                  </span>
                )}
              </div>
              <span className="bar-num">{c.n} routes</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/* ============= PLAN ============= */
function Plan() {
  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-eyebrow">Section 05 · From PDF to Product</div>
          <h1 className="page-title">A plan to ship <em>the actual app.</em></h1>
        </div>
        <div className="page-meta">
          <span>EST. <strong>4–6 WEEKS</strong></span>
          <span>SOLO BUILD</span>
        </div>
      </div>

      <div style={{ fontFamily: 'var(--f-display)', fontSize: 19, lineHeight: 1.55, color: 'var(--ink-2)', maxWidth: 760, marginBottom: 28 }}>
        The static PDF is a routing matrix. The app is a <em>routing service</em> — a small, personal tool that takes a task description and returns a recommendation, learns from what you actually do, and stays out of your way the rest of the time. Below: architecture, screens, and stack.
      </div>

      <div className="plan-grid">
        <div className="plan-cell">
          <div className="plan-num">01 · CORE</div>
          <h3 className="plan-title">What it does</h3>
          <ul>
            <li><strong>Route a task.</strong> User types what they're doing → returns recommended tool, confidence, why, playbook.</li>
            <li><strong>Browse rules.</strong> The full routing table, searchable + filterable.</li>
            <li><strong>Edit rules.</strong> Add, remove, refine routes as your work evolves.</li>
            <li><strong>Track usage.</strong> Quick log: "I used X for Y" → feeds insights and refines rules over time.</li>
          </ul>
        </div>

        <div className="plan-cell">
          <div className="plan-num">02 · ARCHITECTURE</div>
          <h3 className="plan-title">System shape</h3>
          <ul>
            <li><strong>Frontend:</strong> React + Vite, Zustand for state, Tailwind or vanilla CSS tokens.</li>
            <li><strong>Backend:</strong> a thin <code>FastAPI</code> service or <code>Next.js</code> route handlers — minimal.</li>
            <li><strong>LLM layer:</strong> Claude via Anthropic SDK for routing reasoning; embeddings for semantic match against rules.</li>
            <li><strong>Storage:</strong> SQLite (rules, usage log) + a vector index (e.g. <code>sqlite-vss</code> or <code>chromadb</code>).</li>
          </ul>
        </div>

        <div className="plan-cell">
          <div className="plan-num">03 · ROUTING ENGINE</div>
          <h3 className="plan-title">How a recommendation is made</h3>
          <ul>
            <li><strong>1.</strong> Embed the user's task description.</li>
            <li><strong>2.</strong> Pull top-k closest existing rules from the vector index.</li>
            <li><strong>3.</strong> Hand those rules + the task to Claude with a strict JSON schema.</li>
            <li><strong>4.</strong> Persist the (task, recommendation, accepted/overridden) triple — that's the training data for rule refinement.</li>
          </ul>
        </div>

        <div className="plan-cell">
          <div className="plan-num">04 · SCREENS</div>
          <h3 className="plan-title">Interface map</h3>
          <ul>
            <li><strong>Dashboard</strong> — at-a-glance tool split, principles, recent routes.</li>
            <li><strong>Routing Table</strong> — the full ruleset; inline edit; add new rule.</li>
            <li><strong>Ask Router</strong> — the wizard, with accept / override / "remember this" actions.</li>
            <li><strong>Insights</strong> — distribution, drift, suggestions ("you're routing X to Cursor lately, want to add a rule?").</li>
            <li><strong>Settings</strong> — API keys, hotkey, rule import/export (JSON).</li>
          </ul>
        </div>

        <div className="plan-cell">
          <div className="plan-num">05 · DATA MODEL</div>
          <h3 className="plan-title">Tables</h3>
          <ul>
            <li><code>rules</code> — id, task, category_id, tool, priority, why, note, embedding</li>
            <li><code>categories</code> — id, title, glyph</li>
            <li><code>events</code> — id, ts, task_text, recommended_tool, chosen_tool, accepted</li>
            <li><code>tools</code> — id, name, accent, tag</li>
          </ul>
        </div>

        <div className="plan-cell">
          <div className="plan-num">06 · INTEGRATIONS</div>
          <h3 className="plan-title">Where it lives in your day</h3>
          <ul>
            <li><strong>Global hotkey</strong> (⌘⇧R) — popover from anywhere; type, get a route, copy task into the recommended app.</li>
            <li><strong>CLI</strong> — <code>route "fix mcp server bug"</code> for terminal-first flows.</li>
            <li><strong>Browser extension</strong> (later) — detects you opened claude.ai/chatgpt.com and confirms the routing was right.</li>
          </ul>
        </div>
      </div>

      <div className="timeline">
        <div className="timeline-row">
          <div className="timeline-week">Week 1</div>
          <div className="timeline-title">Skeleton + ruleset import</div>
          <div className="timeline-detail">Vite + React app, SQLite, import the 23 rules from this PDF as seed data. Routing Table view fully working (read-only).</div>
        </div>
        <div className="timeline-row">
          <div className="timeline-week">Week 2</div>
          <div className="timeline-title">Routing engine v1</div>
          <div className="timeline-detail">Anthropic SDK wired up. Embeddings for rule matching. Wizard view returns real recommendations with confidence + closest rule.</div>
        </div>
        <div className="timeline-row">
          <div className="timeline-week">Week 3</div>
          <div className="timeline-title">Editing + event log</div>
          <div className="timeline-detail">Add/edit/remove rules in-app. Capture every recommendation event. Insights view backed by real data.</div>
        </div>
        <div className="timeline-row">
          <div className="timeline-week">Week 4</div>
          <div className="timeline-title">Hotkey + CLI</div>
          <div className="timeline-detail">Tauri or Electron shell for the global hotkey popover. Standalone <code>route</code> CLI binary.</div>
        </div>
        <div className="timeline-row">
          <div className="timeline-week">Week 5–6</div>
          <div className="timeline-title">Drift detection + polish</div>
          <div className="timeline-detail">Suggest new rules when usage diverges. Theme + density tweaks. Export/import JSON. Ship to your machine first; consider open-sourcing.</div>
        </div>
      </div>
    </>
  );
}

/* ============= SETTINGS ============= */
function Settings({ tweaks, setTweaks, theme, setTheme }) {
  const set = (k, v) => setTweaks({ ...tweaks, [k]: v });
  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-eyebrow">Section 06 · Settings</div>
          <h1 className="page-title">Make it <em>yours.</em></h1>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h3 className="panel-title">Display</h3>
          <span className="panel-eyebrow">Local preferences</span>
        </div>
        <div className="set-list">
          <div className="set-row">
            <div>
              <div className="k">Dark theme</div>
              <div className="desc">Switch the whole interface to a low-light palette.</div>
            </div>
            <div className="toggle" data-on={theme === 'dark'} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />
          </div>
          <div className="set-row">
            <div>
              <div className="k">Compact density</div>
              <div className="desc">Tighten table rows for power-user scanning.</div>
            </div>
            <div className="toggle" data-on={tweaks.compact} onClick={() => set('compact', !tweaks.compact)} />
          </div>
          <div className="set-row">
            <div>
              <div className="k">Show operator notes</div>
              <div className="desc">Display the inline how-to-use note under each task.</div>
            </div>
            <div className="toggle" data-on={tweaks.showNotes} onClick={() => set('showNotes', !tweaks.showNotes)} />
          </div>
        </div>
      </div>

      <div style={{ height: 24 }} />

      <div className="panel">
        <div className="panel-head">
          <h3 className="panel-title">About this prototype</h3>
          <span className="panel-eyebrow">v0.1</span>
        </div>
        <div style={{ padding: 22, fontFamily: 'var(--f-display)', fontSize: 17, lineHeight: 1.5, color: 'var(--ink-2)' }}>
          This is a designed front-end for Roosa's AI routing plan — a faithful translation of the original PDF into a working interface. All 23 routing rules are real. The wizard calls a local Cursor API proxy. The Build Plan tab outlines what it would take to ship this as an actual product.
        </div>
      </div>
    </>
  );
}

Object.assign(window, { Wizard, Insights, Plan, Settings });
