/* ============================================================
   logo-canvas.jsx
   Renders the SVG mark with current params + animation phase.

   Props:
     - params: full state from <App />
     - playing: bool — whether to animate
     - onSvgRef: callback receiving the <svg> DOM node (for export)
   ============================================================ */

(function () {
  const { useEffect, useRef, useState, useMemo, forwardRef, useImperativeHandle } = React;
  const G = window.Geometry;

  // Easing
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOutCubic = (t) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  function useTime(playing, loopDuration) {
    const [t, setT] = useState(0);
    const startRef = useRef(performance.now());
    const lastTRef = useRef(0);
    const rafRef = useRef(null);

    useEffect(() => {
      // when pausing, freeze; when resuming, shift start so we resume at lastT
      if (!playing) {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        return;
      }
      startRef.current = performance.now() - lastTRef.current * loopDuration * 1000;
      const loop = (now) => {
        const elapsed = (now - startRef.current) / 1000;
        const phase = (elapsed % loopDuration) / loopDuration;
        lastTRef.current = phase;
        setT(phase);
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
      return () => cancelAnimationFrame(rafRef.current);
    }, [playing, loopDuration]);

    return t;
  }

  const LogoCanvas = forwardRef(function LogoCanvas(props, ref) {
    const {
      width, spacing, displacement, angle, balance,
      shape, armAngle, armThickness,
      stripeColor, bgColor, secondaryColor,
      showMask, showBgStripes,
      mode, playing, loopDuration,
    } = props;

    const svgRef = useRef(null);
    useImperativeHandle(ref, () => svgRef.current, []);

    const t = useTime(playing, loopDuration);

    // Apply animation to base params -> animated params
    const animated = useMemo(() => {
      const out = { width, spacing, displacement, angle, balance };
      if (mode === 'pulse') {
        const k = Math.sin(t * Math.PI * 2);
        out.width = Math.max(2, width * (1 + 0.18 * k));
        out.spacing = Math.max(0, spacing * (1 - 0.10 * k));
      } else if (mode === 'drift') {
        // stripes scroll continuously
        out.displacement = displacement + t * (width + spacing) * -1;
      } else if (mode === 'rotate') {
        out.angle = angle + (t * 360);
      }
      return out;
    }, [width, spacing, displacement, angle, balance, mode, t]);

    // Assemble: stripes start offset and converge to position
    const assembleOffset = useMemo(() => {
      if (mode !== 'assemble') return 0;
      const k = 1 - easeOutCubic(Math.min(1, t * 1.4));
      return k * (G.VIEW * 1.2);
    }, [mode, t]);

    // Sweep: clip rect translates across canvas
    const sweepRect = useMemo(() => {
      if (mode !== 'sweep') return null;
      const k = easeInOutCubic(t);
      const x = -G.VIEW * 0.4 + k * G.VIEW * 1.8;
      return { x, y: -G.VIEW * 0.4, width: G.VIEW * 1.8, height: G.VIEW * 1.8 };
    }, [mode, t]);

    // Geometry
    const { arms } = useMemo(
      () => G.chevronArms({
        shape, armAngle, armThickness, balance: animated.balance, armLength: G.VIEW * 0.46,
      }),
      [shape, armAngle, armThickness, animated.balance]
    );

    // Two clip phases for L/R asymmetry via balance: stripe pattern phase
    // shifts +balance for one side, -balance for the other.
    const stripeBase = useMemo(() => G.stripes({
      angle: animated.angle,
      width: animated.width,
      spacing: animated.spacing,
      displacement: animated.displacement + assembleOffset,
    }), [animated.angle, animated.width, animated.spacing, animated.displacement, assembleOffset]);

    const stripeAlt = useMemo(() => G.stripes({
      angle: animated.angle,
      width: animated.width,
      spacing: animated.spacing,
      displacement: animated.displacement - assembleOffset + (animated.balance * 60),
    }), [animated.angle, animated.width, animated.spacing, animated.displacement, animated.balance, assembleOffset]);

    // Build arm clip paths
    const armPaths = arms.map((p, i) => ({
      id: `arm-${i}`,
      d: G.polyToD(p),
      side: i % 2 === 0 ? 'L' : 'R', // even = left bank, odd = right bank
    }));

    // Background stripes (low opacity, full canvas)
    const bgStripes = showBgStripes ? stripeBase : null;

    return (
      <svg
        ref={svgRef}
        viewBox={`0 0 ${G.VIEW} ${G.VIEW}`}
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid meet"
        shapeRendering="geometricPrecision"
      >
        <defs>
          {/* Union of all arms as one clip (used when balance ≈ 0 or for outline) */}
          <clipPath id="cp-all" clipPathUnits="userSpaceOnUse">
            {arms.map((p, i) => (
              <polygon key={i} points={G.polyToPoints(p)} />
            ))}
          </clipPath>

          {/* Per-arm clip paths (so balance can shift stripe phase L vs R) */}
          {armPaths.map((a) => (
            <clipPath id={a.id} key={a.id} clipPathUnits="userSpaceOnUse">
              <path d={a.d} />
            </clipPath>
          ))}

          {/* Sweep clip — combines arms clip with moving rect */}
          {sweepRect && (
            <clipPath id="cp-sweep" clipPathUnits="userSpaceOnUse">
              <rect x={sweepRect.x} y={sweepRect.y} width={sweepRect.width} height={sweepRect.height} />
            </clipPath>
          )}
        </defs>

        {/* Background fill (the artwork bg color, drawn so SVG export is self-contained) */}
        <rect x="0" y="0" width={G.VIEW} height={G.VIEW} fill={bgColor} />

        {/* Optional full-canvas background stripes */}
        {bgStripes && (
          <g opacity="0.10">
            {bgStripes.map((p, i) => (
              <polygon key={'bg-' + i} points={G.polyToPoints(p)} fill={stripeColor} />
            ))}
          </g>
        )}

        {/* Mark: stripes clipped per-arm. Sweep mode adds an extra reveal clip via nesting. */}
        <g clipPath={sweepRect ? 'url(#cp-sweep)' : undefined}>
          {armPaths.map((a) => {
            const polys = a.side === 'L' ? stripeBase : stripeAlt;
            const fill = a.side === 'L' ? stripeColor : (secondaryColor || stripeColor);
            return (
              <g key={a.id} clipPath={`url(#${a.id})`}>
                {polys.map((p, i) => (
                  <polygon key={i} points={G.polyToPoints(p)} fill={fill} />
                ))}
              </g>
            );
          })}
        </g>

        {/* Mask outline overlay */}
        {showMask && (
          <g>
            {arms.map((p, i) => (
              <polygon
                key={'mo-' + i}
                points={G.polyToPoints(p)}
                fill="none"
                stroke={stripeColor}
                strokeOpacity="0.55"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
            ))}
          </g>
        )}
      </svg>
    );
  });

  window.LogoCanvas = LogoCanvas;
})();
