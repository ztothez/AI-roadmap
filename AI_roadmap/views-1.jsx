// Dashboard, Routing Table, Wizard, Insights, Plan, Settings views
const { useState: useStateV, useMemo: useMemoV, useEffect: useEffectV } = React;

function getPeakHoursInfo(date = new Date()) {
  const pacificOffset = getOffsetMinutes('America/Los_Angeles', date);
  const helsinkiOffset = getOffsetMinutes('Europe/Helsinki', date);
  const offsetDiff = (helsinkiOffset - pacificOffset) / 60;
  return {
    today: formatHourRange(5 + offsetDiff, 11 + offsetDiff),
    summer: getReferencePeakHours(date.getFullYear(), 6, 1),
    winter: getReferencePeakHours(date.getFullYear(), 0, 15),
    transition: getReferencePeakHours(date.getFullYear(), 2, 15),
  };
}

function getReferencePeakHours(year, monthIndex, day) {
  const date = new Date(Date.UTC(year, monthIndex, day, 12, 0, 0));
  const pacificOffset = getOffsetMinutes('America/Los_Angeles', date);
  const helsinkiOffset = getOffsetMinutes('Europe/Helsinki', date);
  const offsetDiff = (helsinkiOffset - pacificOffset) / 60;
  return formatHourRange(5 + offsetDiff, 11 + offsetDiff);
}

function getOffsetMinutes(timeZone, date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    timeZoneName: 'shortOffset',
  }).formatToParts(date);
  const value = parts.find(part => part.type === 'timeZoneName')?.value || 'GMT+0';
  const match = value.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
  if (!match) return 0;

  const sign = match[1] === '-' ? -1 : 1;
  const hours = Number(match[2]);
  const minutes = Number(match[3] || 0);
  return sign * (hours * 60 + minutes);
}

function formatHourRange(startHour, endHour) {
  return `${formatHour(startHour)}-${formatHour(endHour)}`;
}

function formatHour(hour) {
  const normalized = ((Math.round(hour) % 24) + 24) % 24;
  return `${String(normalized).padStart(2, '0')}:00`;
}

/* ============= DASHBOARD ============= */
function Dashboard({ goTo }) {
  const tools = window.TOOLS;
  const rows = window.ROWS;
  const counts = useMemoV(() => {
    const c = { claude: 0, gpt: 0, cursor: 0, either: 0 };
    rows.forEach(r => c[r.tool]++);
    return c;
  }, []);
  const total = rows.length;
  const peakHours = useMemoV(() => getPeakHoursInfo(), []);

  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-eyebrow">Personal Routing System · April 2026</div>
          <h1 className="page-title">Roosa's <em>AI tool</em> routing plan.</h1>
        </div>
        <div className="page-meta">
          <span><strong>{total}</strong> rules</span>
          <span><strong>5</strong> categories</span>
          <span><strong>4</strong> tools</span>
        </div>
      </div>

      <div className="stat-grid">
        {Object.values(tools).map(t => (
          <div className="stat" key={t.id}>
            <div className="stat-label">
              <span className="stat-dot" style={{ background: t.accent }} />
              {t.name}
            </div>
            <div className="stat-num">{counts[t.id]}<em>/{total}</em></div>
            <div className="stat-sub">{Math.round(counts[t.id] / total * 100)}% of routes</div>
          </div>
        ))}
      </div>

      <div className="model-guide-card">
        <div className="panel-head">
          <h3 className="panel-title">Use the right model</h3>
          <span className="panel-eyebrow">Cost-aware routing</span>
        </div>
        <div className="model-guide">
          <div className="model-tier" data-tier="haiku">
            <div className="model-name">Haiku</div>
            <div className="model-role">Quick tasks</div>
            <p>Grammar, formatting, brainstorming, translations, short answers.</p>
            <div className="model-cost">$</div>
          </div>
          <div className="model-tier" data-tier="sonnet">
            <div className="model-name">Sonnet</div>
            <div className="model-role">Real work</div>
            <p>Writing, analysis, medium-complexity code, research.</p>
            <div className="model-cost">$$</div>
          </div>
          <div className="model-tier" data-tier="opus">
            <div className="model-name">Opus</div>
            <div className="model-role">Deep thinking</div>
            <p>Complex code, architecture, hard reasoning, multi-step problems.</p>
            <div className="model-cost">$$$</div>
          </div>
        </div>
        <div className="model-cost-note">
          Haiku for simple tasks = 50-70% of budget freed for real work.
        </div>
      </div>

      <div className="peak-hours-card">
        <div className="panel-head">
          <h3 className="panel-title">Work off-peak hours</h3>
          <span className="panel-eyebrow">Helsinki conversion</span>
        </div>
        <div className="peak-hours-body">
          <div className="peak-decision">
            <div className="peak-decision-main">
              <span className="peak-label">Avoid this today</span>
              <strong>{peakHours.today}</strong>
              <p>This is the expensive peak window in Helsinki time. Heavy prompts during this window burn more of your limit.</p>
            </div>
            <div className="peak-decision-side">
              <span className="peak-label">Best times today</span>
              <strong>Before {peakHours.today.split('-')[0]}</strong>
              <strong>After {peakHours.today.split('-')[1]}</strong>
            </div>
          </div>
          <div className="peak-timeline" aria-label="Helsinki day split into off-peak and peak windows">
            <div className="peak-block off">
              <span>Off-peak</span>
              <strong>00:00-{peakHours.today.split('-')[0]}</strong>
            </div>
            <div className="peak-block peak">
              <span>Peak: avoid heavy work</span>
              <strong>{peakHours.today}</strong>
            </div>
            <div className="peak-block off">
              <span>Off-peak</span>
              <strong>{peakHours.today.split('-')[1]}-24:00</strong>
            </div>
          </div>
          <div className="peak-grid">
            <div>
              <span className="peak-label">Anthropic peak window</span>
              <strong>05:00-11:00 Pacific</strong>
            </div>
            <div>
              <span className="peak-label">Finland summer time</span>
              <strong>{peakHours.summer}</strong>
            </div>
            <div>
              <span className="peak-label">Finland winter time</span>
              <strong>{peakHours.winter}</strong>
            </div>
            <div>
              <span className="peak-label">DST mismatch weeks</span>
              <strong>{peakHours.transition}</strong>
            </div>
          </div>
          <div className="peak-note">
            Simple rule: use Opus/Sonnet-heavy tasks outside the avoid window. Quick Haiku-style tasks are fine anytime.
            In normal Finland summer/winter time, peak is usually 15:00-21:00. During short US/EU daylight-saving mismatch weeks, it shifts to 14:00-20:00.
          </div>
        </div>
      </div>

      <div className="divider" />

      <div className="split">
        <div className="panel">
          <div className="panel-head">
            <h3 className="panel-title">Routing principles</h3>
            <span className="panel-eyebrow">Why this exists</span>
          </div>
          <div className="note-list">
            <div className="note-item">
              <span className="nq">A.</span>
              <div><strong>Context lives where the work lives.</strong> ChatGPT keeps personal history; Cursor sees the codebase; Claude holds long documents in one shot.</div>
            </div>
            <div className="note-item">
              <span className="nq">B.</span>
              <div><strong>Design before you build.</strong> Architecture conversations belong in Claude — then ship in Cursor.</div>
            </div>
            <div className="note-item">
              <span className="nq">C.</span>
              <div><strong>Don't move what already works.</strong> Quick fixes, study help and personal routines stay in GPT.</div>
            </div>
            <div className="note-item">
              <span className="nq">D.</span>
              <div><strong>Voice matters for written output.</strong> Cover letters, thesis text, READMEs → Claude, for tone and coherence.</div>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <h3 className="panel-title">Quick actions</h3>
            <span className="panel-eyebrow">Most common</span>
          </div>
          <div style={{ padding: 18, display: 'grid', gap: 10 }}>
            <button className="btn" onClick={() => goTo('wizard')}>
              <Icon name="spark" size={13} /> Ask the router about a task
            </button>
            <button className="btn" data-variant="ghost" onClick={() => goTo('routing')}>
              <Icon name="book" size={13} /> Browse the full routing table
            </button>
            <button className="btn" data-variant="ghost" onClick={() => goTo('plan')}>
              <Icon name="plan" size={13} /> See the build plan
            </button>
            <div style={{
              marginTop: 8, padding: '12px 14px',
              border: '1px dashed var(--line-2)', borderRadius: 6,
              fontSize: 12.5, color: 'var(--ink-3)', lineHeight: 1.5,
              fontFamily: 'var(--f-display)', fontStyle: 'italic'
            }}>
              "If you have to ask which one to use, you probably want the Router. That's why this exists."
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/* ============= ROUTING TABLE ============= */
function RoutingTable({ search, setSearch }) {
  const rows = window.ROWS;
  const cats = window.CATEGORIES;
  const tools = window.TOOLS;

  const [filterTool, setFilterTool] = useStateV('all');
  const [openRow, setOpenRow] = useStateV(null);

  const counts = useMemoV(() => {
    const c = { all: rows.length, claude: 0, gpt: 0, cursor: 0, either: 0 };
    rows.forEach(r => c[r.tool]++);
    return c;
  }, []);

  const visible = useMemoV(() => {
    const q = search.trim().toLowerCase();
    return rows.filter(r => {
      if (filterTool !== 'all' && r.tool !== filterTool) return false;
      if (!q) return true;
      return (r.task + ' ' + r.why + ' ' + r.note).toLowerCase().includes(q);
    });
  }, [filterTool, search]);

  const grouped = useMemoV(() => {
    return cats.map(c => ({ ...c, items: visible.filter(r => r.cat === c.id) })).filter(g => g.items.length > 0);
  }, [visible]);

  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-eyebrow">Section 02 · Routing Table</div>
          <h1 className="page-title">Every task, <em>routed.</em></h1>
        </div>
        <div className="page-meta">
          <span><strong>{visible.length}</strong> shown</span>
          <span><strong>{rows.length}</strong> total</span>
        </div>
      </div>

      <div className="tablebar">
        <div className="chips">
          {[
            { id: 'all',    label: 'All',     dot: null },
            { id: 'claude', label: 'Claude',  dot: tools.claude.accent },
            { id: 'cursor', label: 'Cursor',  dot: tools.cursor.accent },
            { id: 'gpt',    label: 'GPT',     dot: tools.gpt.accent },
            { id: 'either', label: 'Either',  dot: tools.either.accent },
          ].map(c => (
            <button key={c.id} className="chip" data-active={filterTool === c.id} onClick={() => setFilterTool(c.id)}>
              {c.dot && <span className="chip-dot" style={{ background: c.dot }} />}
              {c.label}
              <span className="chip-count">{counts[c.id]}</span>
            </button>
          ))}
        </div>
        <div className="rt-search">
          <Icon name="search" size={13} />
          <input placeholder="Filter by keyword…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      {grouped.length === 0 && (
        <div style={{ padding: 60, textAlign: 'center', color: 'var(--ink-3)', fontFamily: 'var(--f-display)', fontStyle: 'italic', fontSize: 18 }}>
          No routes match. Try clearing the filter.
        </div>
      )}

      {grouped.map(g => (
        <div className="cat-block" key={g.id}>
          <div className="cat-head">
            <span className="cat-num">§ {g.glyph}</span>
            <h2 className="cat-title">{g.title}</h2>
            <span className="cat-count">{g.items.length} routes</span>
          </div>
          {g.items.map((r, i) => {
            const tool = tools[r.tool];
            const open = openRow === `${g.id}-${i}-${r.task}`;
            const id = `${g.id}-${i}-${r.task}`;
            return (
              <React.Fragment key={id}>
                <div className="row" data-open={open} onClick={() => setOpenRow(open ? null : id)}>
                  <div className="row-num">{String(i + 1).padStart(2, '0')}</div>
                  <div className="row-task">
                    {r.task}
                    {r.note && <span className="row-task-note">→ {r.note}</span>}
                  </div>
                  <div>
                    <span className="ttag" data-tool={r.tool}>
                      <span className="ttag-dot" style={{ background: tool.accent }} />
                      {tool.short}
                    </span>
                  </div>
                  <div className="pri" data-p={r.priority}>{r.priority}</div>
                  <div className="pri" style={{ border: 'none', color: 'var(--ink-4)', padding: 0 }}>{tool.tag}</div>
                  <div className="row-chev"><Icon name="chev" size={12} /></div>
                </div>
                {open && (
                  <div className="row-detail">
                    <div>
                      <h4>Why this routing</h4>
                      <p>{r.why}</p>
                      {r.note && (<>
                        <h4>Operating note</h4>
                        <p style={{ fontSize: 15, fontStyle: 'italic' }}>{r.note}</p>
                      </>)}
                    </div>
                    <div>
                      <h4>Metadata</h4>
                      <div className="meta-list">
                        <div className="ml-row"><span className="ml-k">Category</span><span className="ml-v">{g.title}</span></div>
                        <div className="ml-row"><span className="ml-k">Tool</span><span className="ml-v">{tool.name}</span></div>
                        <div className="ml-row"><span className="ml-k">Priority</span><span className="ml-v">{r.priority}</span></div>
                        <div className="ml-row"><span className="ml-k">Route ID</span><span className="ml-v" style={{fontFamily:'var(--f-mono)', fontSize:11}}>{tool.tag}-{g.glyph}-{String(i + 1).padStart(2, '0')}</span></div>
                      </div>
                    </div>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      ))}
    </>
  );
}

Object.assign(window, { Dashboard, RoutingTable });
