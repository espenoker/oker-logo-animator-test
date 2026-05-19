/* ============================================================
   app.jsx
   Root app: state, randomization, layout.
   ============================================================ */

(function () {
  const { useState, useRef, useCallback, useMemo, useEffect } = React;
  const { LogoCanvas, ControlPanel, LogoExport } = window;

  // Default parameters — chosen to look strong out of the box.
  const DEFAULTS = {
    // Geometry
    width: 100,
    spacing: 30,
    displacement: 0,
    angle: -50,
    balance: 0,
    // Silhouette
    shape: 'double',
    armAngle: 28,
    armThickness: 180,
    // Mask / bg
    showMask: false,
    showBgStripes: false,
    // Colors
    paletteName: 'ORN/WHT',
    bgColor: '#ff5a1f',
    stripeColor: '#ffffff',
    secondaryColor: '#ffffff',
    // Animation
    mode: 'pulse',
    playing: true,
    loopDuration: 2.0,
    // Export
    exportSize: 1080,
    exportFps: 30,
    transparentBg: false,
  };

  // Composition presets that ALWAYS look intentional. Random picks one
  // and jitters within a tight range.
  const PRESETS = [
    { shape: 'double', armAngle: 28, armThickness: 180, width: 100, spacing: 30, angle: -50, balance: 0 },
    { shape: 'chevron', armAngle: 32, armThickness: 220, width: 60,  spacing: 12, angle: -38, balance: 0.15 },
    { shape: 'k',       armAngle: 22, armThickness: 150, width: 140, spacing: 56, angle: 60,  balance: -0.3 },
    { shape: 'double',  armAngle: 38, armThickness: 240, width: 36,  spacing: 8,  angle: -28, balance: 0 },
    { shape: 'arrow',   armAngle: 30, armThickness: 200, width: 90,  spacing: 24, angle: 0,   balance: 0 },
    { shape: 'chevron', armAngle: 18, armThickness: 280, width: 24,  spacing: 6,  angle: -56, balance: 0 },
    { shape: 'double',  armAngle: 52, armThickness: 120, width: 18,  spacing: 30, angle: 22,  balance: 0.4 },
    { shape: 'k',       armAngle: 30, armThickness: 200, width: 70,  spacing: 18, angle: -64, balance: 0 },
  ];

  const PALETTES_RAND = [
    { name: 'ORN/WHT', bg: '#ff5a1f', fg: '#ffffff' },
    { name: 'ORN/BLK', bg: '#ff5a1f', fg: '#0a0a0b' },
    { name: 'BLU/BEI', bg: '#1f3fdb', fg: '#f1e6ce' },
    { name: 'RED/BLU', bg: '#e8341c', fg: '#1f3fdb' },
    { name: 'BLK/ORN', bg: '#0a0a0b', fg: '#ff5a1f' },
    { name: 'YLW/BLK', bg: '#f7d716', fg: '#0a0a0b' },
    { name: 'INK/ORN', bg: '#13233a', fg: '#ff7a1f' },
    { name: 'CRM/RED', bg: '#f1e6ce', fg: '#e8341c' },
    { name: 'COB/WHT', bg: '#0033a0', fg: '#ffffff' },
  ];

  const rand = (a, b) => a + Math.random() * (b - a);
  const choice = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // Compute perceived lightness of a hex color (0..1) — for inverting HUD text on light bg
  function isLight(hex) {
    if (!hex || hex[0] !== '#') return false;
    const h = hex.replace('#', '');
    const r = parseInt(h.substring(0, 2), 16);
    const g = parseInt(h.substring(2, 4), 16);
    const b = parseInt(h.substring(4, 6), 16);
    const l = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return l > 0.55;
  }

  function App() {
    const [params, setParams] = useState(DEFAULTS);
    const [toast, setToast] = useState(null);
    const [isRecording, setIsRecording] = useState(false);
    const [recProgress, setRecProgress] = useState(0);
    const svgRef = useRef(null);

    const setParam = useCallback((k, v) => {
      setParams(prev => ({ ...prev, [k]: v }));
    }, []);

    const showToast = useCallback((msg) => {
      setToast({ msg, t: Date.now() });
      setTimeout(() => setToast(t => (t && Date.now() - t.t >= 1700 ? null : t)), 1800);
    }, []);

    const randomize = useCallback(() => {
      const preset = choice(PRESETS);
      const pal = choice(PALETTES_RAND);
      setParams(prev => ({
        ...prev,
        ...preset,
        // jitter
        width:        Math.round(preset.width   * rand(0.85, 1.15)),
        spacing:      Math.round(preset.spacing * rand(0.7, 1.3)),
        displacement: Math.round(rand(-60, 60)),
        angle:        Math.round(preset.angle + rand(-12, 12)),
        balance:      preset.balance + rand(-0.1, 0.1),
        armAngle:     Math.round(preset.armAngle + rand(-4, 4)),
        armThickness: Math.round(preset.armThickness * rand(0.9, 1.1)),
        bgColor:      pal.bg,
        stripeColor:  pal.fg,
        secondaryColor: pal.fg,
        paletteName:  pal.name,
      }));
      showToast('Randomized');
    }, [showToast]);

    const reset = useCallback(() => {
      setParams(prev => ({ ...DEFAULTS, playing: prev.playing, mode: prev.mode, loopDuration: prev.loopDuration }));
      showToast('Reset to default');
    }, [showToast]);

    const togglePlay = useCallback(() => {
      setParams(prev => ({ ...prev, playing: !prev.playing }));
    }, []);

    // Keyboard shortcuts
    useEffect(() => {
      const onKey = (e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
        else if (e.key === 'r' || e.key === 'R') { randomize(); }
        else if (e.key === 'Escape') { reset(); }
      };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }, [togglePlay, randomize, reset]);

    const onExportSVG = useCallback(async () => {
      if (!svgRef.current) return;
      try {
        await LogoExport.exportSVG(svgRef.current, {
          transparent: params.transparentBg,
          exportSize: params.exportSize,
        });
        showToast('SVG exported');
      } catch (e) { console.error(e); showToast('SVG export failed'); }
    }, [params, showToast]);

    const onExportPNG = useCallback(async () => {
      if (!svgRef.current) return;
      try {
        await LogoExport.exportPNG(svgRef.current, {
          transparent: params.transparentBg,
          exportSize: params.exportSize,
        });
        showToast('PNG exported');
      } catch (e) { console.error(e); showToast('PNG export failed'); }
    }, [params, showToast]);

    const onExportWebM = useCallback(async () => {
      if (!svgRef.current) return;
      const wasPlaying = params.playing;
      setParams(p => ({ ...p, playing: true })); // ensure playback during capture
      setIsRecording(true);
      setRecProgress(0);
      try {
        await LogoExport.exportWebM(svgRef.current, {
          transparent: params.transparentBg,
          exportSize: params.exportSize,
          exportFps: params.exportFps,
          loopDuration: params.loopDuration,
        }, (p) => setRecProgress(p));
        showToast('WebM exported');
      } catch (e) {
        console.error(e); showToast('WebM export failed: ' + (e.message || e));
      } finally {
        setIsRecording(false);
        setRecProgress(0);
        setParams(p => ({ ...p, playing: wasPlaying }));
      }
    }, [params, showToast]);

    const lightBg = isLight(params.bgColor);

    return (
      <React.Fragment>
        <div className="stage">
          <div className="stage-bg" style={{ background: params.bgColor }} />
          <div className="stage-art">
            <span className="cross tl" />
            <span className="cross tr" />
            <span className="cross bl" />
            <span className="cross br" />
            <LogoCanvas ref={svgRef} {...params} />
          </div>
        </div>

        <div className={'ticker' + (lightBg ? ' on-light' : '')}>
          <div>
            <span className="dot" />
            OKER LOGO ANIMATOR TEST
          </div>
          <div>
            {params.mode.toUpperCase()} · {params.loopDuration.toFixed(1)}S · {params.exportSize}PX
          </div>
        </div>

        <div className={'hud' + (lightBg ? ' on-light' : '')}>
          <div>{params.shape.toUpperCase()} · {params.paletteName || 'CUSTOM'}</div>
          <div style={{ opacity: 0.7 }}>SPACE · PLAY/PAUSE  ·  R · RANDOM  ·  ESC · RESET</div>
        </div>

        <ControlPanel
          params={params}
          setParam={setParam}
          setParams={setParams}
          randomize={randomize}
          reset={reset}
          togglePlay={togglePlay}
          onExportSVG={onExportSVG}
          onExportPNG={onExportPNG}
          onExportWebM={onExportWebM}
          isRecording={isRecording}
          recordingProgress={recProgress}
        />

        {toast && <div className="toast" key={toast.t}>{toast.msg}</div>}
      </React.Fragment>
    );
  }

  ReactDOM.createRoot(document.getElementById('root')).render(<App />);
})();
