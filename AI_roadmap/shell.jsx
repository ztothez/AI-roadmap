// App shell: Sidebar, Topbar, brand
const { useState, useEffect, useMemo, useRef } = React;

const Icon = ({ name, size = 14 }) => {
  // tiny inline glyphs
  const paths = {
    search: <><circle cx="11" cy="11" r="6"/><path d="m20 20-3.5-3.5"/></>,
    cmd:    <><path d="M9 6a3 3 0 1 0 0 3h9a3 3 0 1 0 0-3v9a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3z"/></>,
    moon:   <><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></>,
    sun:    <><circle cx="12" cy="12" r="4"/><path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6l1.4 1.4m10 10 1.4 1.4m0-12.8L17 7m-10 10-1.4 1.4"/></>,
    chev:   <><path d="m9 5 7 7-7 7"/></>,
    spark:  <><path d="M12 3v6m0 6v6M3 12h6m6 0h6M5.6 5.6l4.2 4.2m4.4 4.4 4.2 4.2m0-12.8-4.2 4.2m-4.4 4.4-4.2 4.2"/></>,
    book:   <><path d="M4 5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2zm14 14H7"/></>,
    grid:   <><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></>,
    chart:  <><path d="M3 3v18h18M7 14l3-3 4 4 5-7"/></>,
    cog:    <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/></>,
    plan:   <><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
};

function Sidebar({ view, setView }) {
  const tools = window.TOOLS;
  const navItems = [
    { id: 'dashboard', label: 'Dashboard',  num: '01', key: 'D', icon: 'grid' },
    { id: 'routing',   label: 'Routing',    num: '02', key: 'R', icon: 'book' },
    { id: 'wizard',    label: 'Ask Router', num: '03', key: 'W', icon: 'spark' },
    { id: 'insights',  label: 'Insights',   num: '04', key: 'I', icon: 'chart' },
    { id: 'plan',      label: 'Build Plan', num: '05', key: 'P', icon: 'plan' },
    { id: 'settings',  label: 'Settings',   num: '06', key: 'S', icon: 'cog' },
  ];

  return (
    <aside className="sidebar">
      <div>
        <div className="brand">
          <span className="brand-mark">R</span>
          <span className="brand-name">Route</span>
          <span className="brand-sub">v0.1 · Roosa</span>
        </div>
      </div>

      <div className="user-pill">
        <div className="user-avatar">R</div>
        <div>
          <div className="user-name">Roosa</div>
          <div className="user-role">Operator · UTU</div>
        </div>
      </div>

      <div>
        <div className="nav-label">Workspace</div>
        <nav className="nav">
          {navItems.map(item => (
            <button
              key={item.id}
              className="nav-item"
              data-active={view === item.id}
              onClick={() => setView(item.id)}
            >
              <span className="nav-num">{item.num}</span>
              <Icon name={item.icon} />
              <span>{item.label}</span>
              <kbd>{item.key}</kbd>
            </button>
          ))}
        </nav>
      </div>

      <div>
        <div className="nav-label">Tool Legend</div>
        <div className="legend">
          {Object.values(tools).map(t => (
            <div key={t.id} className="legend-row">
              <span className="legend-dot" style={{ background: t.accent }} />
              <span>{t.name}</span>
              <span className="legend-tag">{t.tag}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="sidebar-foot">
        <span>{window.ROWS.length} RULES</span>
        <span>TEAM OWNERSHIP</span>
      </div>
    </aside>
  );
}

function Topbar({ view, theme, setTheme, search, setSearch }) {
  const titles = {
    dashboard: ['Workspace', 'Dashboard'],
    routing:   ['Workspace', 'Routing Table'],
    wizard:    ['Workspace', 'Ask the Router'],
    insights:  ['Workspace', 'Insights'],
    plan:      ['Workspace', 'Build Plan'],
    settings:  ['Workspace', 'Settings'],
  };
  const [a, b] = titles[view] || ['', ''];
  return (
    <div className="topbar">
      <div className="crumbs">
        {a} <span style={{ opacity: 0.4, margin: '0 8px' }}>/</span> <strong>{b}</strong>
      </div>
      <div className="topbar-search">
        <Icon name="search" size={13} />
        <input
          placeholder="Search tasks, tools, notes…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <kbd>⌘K</kbd>
      </div>
      <button
        className="icon-btn"
        title="Toggle theme"
        onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
      >
        <Icon name={theme === 'light' ? 'moon' : 'sun'} />
      </button>
    </div>
  );
}

Object.assign(window, { Icon, Sidebar, Topbar });
