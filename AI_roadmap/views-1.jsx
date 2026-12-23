// Dashboard, Routing Table, Wizard, Insights, Plan, Settings views
const { useState: useStateV, useMemo: useMemoV, useEffect: useEffectV } = React;

/* ============= DASHBOARD ============= */
function Dashboard({ goTo }) {
  const tools = window.TOOLS;
  const rows = window.ROWS;
  const counts = useMemoV(() => {
    const c = Object.fromEntries(Object.keys(tools).map(id => [id, 0]));
    rows.forEach(r => c[r.tool]++);
    return c;
  }, []);
  const total = rows.length;


  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-eyebrow">Personal Routing System</div>
          <h1 className="page-title">Roosa's <em>AI tool</em> routing plan.</h1>
        </div>
        <div className="page-meta">
          <span><strong>{total}</strong> rules</span>
          <span><strong>{window.CATEGORIES.length}</strong> categories</span>
          <span><strong>{Object.keys(tools).length}</strong> tools</span>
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
            <div className="stat-sub">{t.role}</div>
          </div>
        ))}
      </div>

      <div className="split">
        <div className="panel">
          <div className="panel-head">
            <h3 className="panel-title">Routing principles</h3>
            <span className="panel-eyebrow">Why this exists</span>
          </div>
          <div className="note-list">
            <p>{window.DEV_FLOW}</p>
            <p>One owner per task. Roosa sets priorities and resolves disagreements.</p>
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
    const c = Object.fromEntries(Object.keys(tools).map(id => [id, 0]));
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
            ...Object.values(tools).map(t => ({ id: t.id, label: t.name, dot: t.accent })),
          ].map(c => (
            <button key={c.id} className="chip" data-active={filterTool === c.id} onClick={() => setFilterTool(c.id)}>
              {c.dot && <span className="chip-dot" style={{ background: c.dot }} />}
              {c.label}
              <span className="chip-count">{c.id === 'all' ? rows.length : counts[c.id]}</span>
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
