window.DEV_FLOW = "Codex builds and commits. Claude Code reviews and runs tests, returning findings to Codex. After Roosa approves, Antigravity deploys and updates Jira.";

function loadOwners(owners) {
  window.TOOLS = Object.fromEntries(owners.map(owner => [owner.id, {
    ...owner, short: owner.name, accent: `var(--c-${owner.hue})`
  }]));
  const active = owners.filter(owner => owner.category);
  window.CATEGORIES = active.map((owner, index) => ({
    id: owner.id, title: owner.category, glyph: String(index + 1).padStart(2, '0')
  }));
  window.ROWS = active.map(owner => ({
    cat: owner.id, tool: owner.id, task: owner.role, why: owner.why,
    note: owner.note, priority: owner.priority
  }));
}
