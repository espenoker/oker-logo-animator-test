/* ============================================================
   control-panel.jsx
   Left-rail Tweaks UI: sliders, swatches, toggles, export.
   ============================================================ */

(function () {
  const { useState, useRef } = React;

  // Curated palettes — bold brand-identity contrasts from the brief
  const PALETTES = [
    { name: 'ORN/WHT', bg: '#ff5a1f', fg: '#ffffff', alt: '#ffffff' },
    { name: 'ORN/BLK', bg: '#ff5a1f', fg: '#0a0a0b', alt: '#0a0a0b' },
    { name: 'BLU/BEI', bg: '#1f3fdb', fg: '#f1e6ce', alt: '#f1e6ce' },
    { name: 'RED/BLU', bg: '#e8341c', fg: '#1f3fdb', alt: '#1f3fdb' },
    { name: 'RED/BLK', bg: '#e8341c', fg: '#0a0a0b', alt: '#ffffff' },
    { name: 'BLK/ORN', bg: '#0a0a0b', fg: '#ff5a1f', alt: '#f1e6ce' },
    { name: 'GRN/CRM', bg: '#0c4a2a', fg: '#f1e6ce', alt: '#f1e6ce' },
    { name: 'YLW/BLK', bg: '#f7d716', fg: '#0a0a0b', alt: '#0a0a0b' },
    { name: 'CYN/MAG', bg: '#0fbdd6', fg: '#e8198b', alt: '#e8198b' },
    { name: 'CRM/RED', bg: '#f1e6ce', fg: '#e8341c', alt: '#e8341c' },
    { name: 'BLK/WHT', bg: '#0a0a0b', fg: '#f5f5f4', alt: '#f5f5f4' },
    { name: 'INK/ORN', bg: '#13233a', fg: '#ff7a1f', alt: '#ff7a1f' },
    { name: 'PUR/LIM', bg: '#3e1bf2', fg: '#d6f51c', alt: '#d6f51c' },
    { name: 'BUR/SND', bg: '#5a1010', fg: '#e8c98a', alt: '#e8c98a' },
    { name: 'TER/IVR', bg: '#c34a26', fg: '#ece6da', alt: '#ece6da' },
    { name: 'COB/WHT', bg: '#0033a0', fg: '#ffffff', alt: '#ffffff' },
  ];

  const SHAPES = ['CHEVRON', 'DOUBLE', 'K', 'ARROW'];
  const MODES = [
    { id: 'assemble', label: 'ASSEMBLE' },
    { id: 'pulse',    label: 'PULSE'    },
    { id: 'sweep',    label: 'SWEEP'    },
    { id: 'drift',    label: 'DRIFT'    },
    { id: 'rotate',   label: 'ROTATE'   },
  ];

  function Slider({ label, value, min, max, step, onChange, format }) {
    const display = format ? format(value) : String(value);
    return (
      <div className="slider">
        <div className="slider-head">
          <span className="label">{label}</span>
          <span className="val">{display}</span>
        </div>
        <input
          type="range"
          min={min} max={max} step={step ?? 1}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </div>
    );
  }

  function ToggleRow({ options, value, onChange }) {
    return (
      <div className="toggle-row">
        {options.map(opt => {
          const id = typeof opt === 'string' ? opt : opt.id;
          const label = typeof opt === 'string' ? opt : opt.label;
          return (
            <button
              key={id}
              className={'opt' + (value === id ? ' on' : '')}
              onClick={() => onChange(id)}
            >{label}</button>
          );
        })}
      </div>
    );
  }

  function ControlPanel(props) {
    const {
      params, setParam, setParams,
      randomize, reset, togglePlay,
      onExportSVG, onExportPNG, onExportWebM,
      isRecording, recordingProgress,
    } = props;
    const [tab, setTab] = useState('logo'); // 'logo' | 'animator'

    const applyPalette = (p) => {
      setParams(prev => ({ ...prev, bgColor: p.bg, stripeColor: p.fg, secondaryColor: p.alt, paletteName: p.name }));
    };

    return (
      <aside className="panel">
        {/* Header */}
        <div className="panel-head">
          <div className="panel-mark" aria-hidden="true">
            {/* mini chevron glyph */}
            <svg viewBox="0 0 24 24" width="20" height="20">
              <polygon points="4,18 12,6 14,8 8,18" fill="#fff" />
              <polygon points="14,18 20,9.5 18,7.5 12,18" fill="#fff" />
            </svg>
          </div>
          <div className="panel-title">
            OKER LOGO ANIMATOR
            <span className="sub">TEST · v0.4</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="tabs">
          <button className={'tab' + (tab === 'logo' ? ' active' : '')} onClick={() => setTab('logo')}>
            01 · LOGO
          </button>
          <button className={'tab' + (tab === 'animator' ? ' active' : '')} onClick={() => setTab('animator')}>
            02 · ANIMATOR
          </button>
        </div>

        <div className="panel-body">
          {tab === 'logo' && (
            <React.Fragment>
              {/* Generator */}
              <div className="section">
                <div className="section-title">
                  <span>Generator</span><span className="idx">A.01</span>
                </div>
                <div className="btn-row">
                  <button className="btn solid" onClick={randomize}>Random</button>
                  <button className="btn" onClick={reset}>Reset</button>
                  <button className="btn" onClick={togglePlay}>{params.playing ? 'Pause' : 'Play'}</button>
                </div>
              </div>

              {/* Geometry */}
              <div className="section">
                <div className="section-title">
                  <span>Geometry</span><span className="idx">A.02</span>
                </div>
                <Slider label="Width"        value={params.width}        min={4}   max={260} step={1} onChange={v => setParam('width', v)} />
                <Slider label="Spacing"      value={params.spacing}      min={0}   max={140} step={1} onChange={v => setParam('spacing', v)} />
                <Slider label="Displacement" value={params.displacement} min={-200} max={200} step={1} onChange={v => setParam('displacement', v)} />
                <Slider label="Angle"        value={params.angle}        min={-90} max={90}  step={1} onChange={v => setParam('angle', v)} format={v => v + '°'} />
                <Slider label="Balance"      value={params.balance}      min={-1}  max={1}   step={0.01} onChange={v => setParam('balance', v)} format={v => v.toFixed(2)} />
              </div>

              {/* Shape */}
              <div className="section">
                <div className="section-title">
                  <span>Silhouette</span><span className="idx">A.03</span>
                </div>
                <ToggleRow
                  options={SHAPES.map(s => ({ id: s.toLowerCase(), label: s }))}
                  value={params.shape}
                  onChange={v => setParam('shape', v)}
                />
                <div style={{ height: 10 }} />
                <Slider label="Arm Angle"     value={params.armAngle}     min={5}  max={75}  step={1} onChange={v => setParam('armAngle', v)} format={v => v + '°'} />
                <Slider label="Arm Thickness" value={params.armThickness} min={40} max={340} step={1} onChange={v => setParam('armThickness', v)} />
              </div>

              {/* Mask toggle */}
              <div className="section">
                <div className="section-title">
                  <span>Mask</span><span className="idx">A.04</span>
                </div>
                <ToggleRow
                  options={[
                    { id: 'hide', label: 'HIDE MASK' },
                    { id: 'show', label: 'DRAW MASK' },
                  ]}
                  value={params.showMask ? 'show' : 'hide'}
                  onChange={v => setParam('showMask', v === 'show')}
                />
                <div style={{ height: 8 }} />
                <ToggleRow
                  options={[
                    { id: 'off', label: 'BG CLEAN' },
                    { id: 'on',  label: 'BG STRIPES' },
                  ]}
                  value={params.showBgStripes ? 'on' : 'off'}
                  onChange={v => setParam('showBgStripes', v === 'on')}
                />
              </div>

              {/* Colors */}
              <div className="section">
                <div className="section-title">
                  <span>Palette</span><span className="idx">A.05</span>
                </div>
                <div className="swatches">
                  {PALETTES.map(p => {
                    const active = params.paletteName === p.name;
                    return (
                      <button
                        key={p.name}
                        className={'swatch' + (active ? ' on' : '')}
                        onClick={() => applyPalette(p)}
                        title={p.name}
                      >
                        <span className="chip" style={{
                          background: `linear-gradient(135deg, ${p.bg} 0%, ${p.bg} 50%, ${p.fg} 50%, ${p.fg} 100%)`
                        }} />
                      </button>
                    );
                  })}
                </div>
                <div className="picker-row">
                  <label>BG</label>
                  <input type="color" value={params.bgColor} onChange={e => setParam('bgColor', e.target.value)} />
                  <label>SHAPE</label>
                  <input type="color" value={params.stripeColor} onChange={e => setParam('stripeColor', e.target.value)} />
                  <label>ALT</label>
                  <input type="color" value={params.secondaryColor} onChange={e => setParam('secondaryColor', e.target.value)} />
                </div>
              </div>
            </React.Fragment>
          )}

          {tab === 'animator' && (
            <React.Fragment>
              {/* Mode */}
              <div className="section">
                <div className="section-title">
                  <span>Animation Mode</span><span className="idx">B.01</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
                  {MODES.map(m => (
                    <button
                      key={m.id}
                      className={'opt ' + (params.mode === m.id ? 'on' : '')}
                      style={{
                        padding: '10px 8px',
                        border: '1px solid var(--hairline)',
                        background: params.mode === m.id ? 'var(--ink)' : 'transparent',
                        color: params.mode === m.id ? '#0a0a0b' : 'var(--ink-faint)',
                        fontFamily: 'var(--mono)',
                        fontSize: 10,
                        letterSpacing: '0.16em',
                        textAlign: 'center',
                        cursor: 'pointer',
                      }}
                      onClick={() => setParam('mode', m.id)}
                    >{m.label}</button>
                  ))}
                </div>
                <div style={{ height: 10 }} />
                <Slider
                  label="Loop"
                  value={params.loopDuration}
                  min={0.4} max={8} step={0.1}
                  onChange={v => setParam('loopDuration', v)}
                  format={v => v.toFixed(1) + 's'}
                />
                <div className="btn-row" style={{ marginTop: 4 }}>
                  <button className="btn solid" onClick={togglePlay}>{params.playing ? 'Pause' : 'Play'}</button>
                  <button className="btn" onClick={() => setParam('mode', params.mode)}>Restart</button>
                  <button className="btn" onClick={randomize}>Random</button>
                </div>
              </div>

              {/* Export */}
              <div className="section">
                <div className="section-title">
                  <span>Export</span><span className="idx">B.02</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 8 }}>
                  <div>
                    <span className="field-label">Resolution</span>
                    <input
                      type="number" value={params.exportSize}
                      min={64} max={4096} step={8}
                      onChange={e => setParam('exportSize', Math.max(64, Math.min(4096, Number(e.target.value) || 1080)))}
                    />
                  </div>
                  <div>
                    <span className="field-label">Frames/s</span>
                    <input
                      type="number" value={params.exportFps}
                      min={12} max={60} step={1}
                      onChange={e => setParam('exportFps', Math.max(12, Math.min(60, Number(e.target.value) || 30)))}
                    />
                  </div>
                </div>
                <div style={{ marginBottom: 8 }}>
                  <ToggleRow
                    options={[
                      { id: 'solid',  label: 'SOLID BG' },
                      { id: 'transp', label: 'TRANSPARENT' },
                    ]}
                    value={params.transparentBg ? 'transp' : 'solid'}
                    onChange={v => setParam('transparentBg', v === 'transp')}
                  />
                </div>
                <div className="btn-row">
                  <button className="btn" onClick={onExportSVG}>SVG</button>
                  <button className="btn" onClick={onExportPNG}>PNG</button>
                  <button className="btn hot" onClick={onExportWebM} disabled={isRecording}>
                    {isRecording ? `REC ${Math.round(recordingProgress * 100)}%` : 'WEBM'}
                  </button>
                </div>
                <p style={{
                  fontFamily: 'var(--mono)', fontSize: 9.5, letterSpacing: '0.1em',
                  color: 'var(--ink-faint)', marginTop: 10, lineHeight: 1.5,
                }}>
                  SVG · vector source. PNG · current frame, single image. WEBM · records one full loop at selected fps.
                </p>
              </div>
            </React.Fragment>
          )}
        </div>

        <div className="footer">
          <span className="live">{params.playing ? 'LIVE' : 'PAUSED'}</span>
          <span>{params.shape.toUpperCase()} · {params.exportSize}px</span>
        </div>
      </aside>
    );
  }

  window.ControlPanel = ControlPanel;
})();
