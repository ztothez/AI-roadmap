// Tweaks for Route — surprise tweaks
const TweakDefaults = /*EDITMODE-BEGIN*/{
  "accent": "default",
  "showRouteIds": true,
  "italicTitles": true,
  "tableStripes": false
}/*EDITMODE-END*/;

function Tweaks() {
  const [tweaks, setTweaks] = useTweaks(TweakDefaults);

  React.useEffect(() => {
    const root = document.documentElement;
    // Accent palettes
    const palettes = {
      default: null,
      desaturated: { teal: '60% 0.04 180', blue: '50% 0.05 255', purple: '50% 0.05 305', amber: '70% 0.06 70' },
      vivid:       { teal: '60% 0.16 180', blue: '50% 0.20 255', purple: '50% 0.20 305', amber: '70% 0.18 70' },
      mono:        { teal: '40% 0 0', blue: '30% 0 0', purple: '50% 0 0', amber: '60% 0 0' },
    };
    const p = palettes[tweaks.accent];
    if (p) {
      root.style.setProperty('--c-teal',   `oklch(${p.teal})`);
      root.style.setProperty('--c-blue',   `oklch(${p.blue})`);
      root.style.setProperty('--c-purple', `oklch(${p.purple})`);
      root.style.setProperty('--c-amber',  `oklch(${p.amber})`);
    } else {
      root.style.removeProperty('--c-teal');
      root.style.removeProperty('--c-blue');
      root.style.removeProperty('--c-purple');
      root.style.removeProperty('--c-amber');
    }
    root.dataset.italicTitles = tweaks.italicTitles ? 'on' : 'off';
    root.dataset.tableStripes = tweaks.tableStripes ? 'on' : 'off';
    root.dataset.showRouteIds = tweaks.showRouteIds ? 'on' : 'off';
  }, [tweaks]);

  return (
    <TweaksPanel title="Tweaks">
      <TweakSection title="Palette">
        <TweakRadio
          value={tweaks.accent}
          onChange={v => setTweaks({ accent: v })}
          options={[
            { value: 'default', label: 'Refined' },
            { value: 'desaturated', label: 'Desaturated' },
            { value: 'vivid', label: 'Vivid' },
            { value: 'mono', label: 'Mono' },
          ]}
        />
      </TweakSection>
      <TweakSection title="Display">
        <TweakToggle label="Italic page titles" value={tweaks.italicTitles} onChange={v => setTweaks({ italicTitles: v })} />
        <TweakToggle label="Show route IDs" value={tweaks.showRouteIds} onChange={v => setTweaks({ showRouteIds: v })} />
        <TweakToggle label="Table stripes" value={tweaks.tableStripes} onChange={v => setTweaks({ tableStripes: v })} />
      </TweakSection>
    </TweaksPanel>
  );
}

window.RouteTweaks = Tweaks;
