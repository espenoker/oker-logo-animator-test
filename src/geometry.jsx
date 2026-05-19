/* ============================================================
   geometry.jsx
   Pure geometry helpers for the logo mark.

   The mark is built from two banks of diagonal stripes, clipped
   by a chevron silhouette. The silhouette has 2 or 4 "arms"
   emanating from the center point of the canvas; each arm is a
   thick parallelogram. Stripes are parallel polygon strips at
   user-defined `angle`, masked by the silhouette.

   Functions exposed on window.Geometry:
     - chevronArms(p)   -> { arms: [polygon, polygon, ...] }
     - stripes(p)       -> [polygon, polygon, ...]
     - polyToPath(poly) -> "M x y L x y …Z" string
   ============================================================ */

(function () {
  const VIEW = 1000;

  /**
   * Build a thick parallelogram from origin (cx,cy) extending along
   * (dx,dy) for `length`, with thickness `t` along the perpendicular (px,py).
   */
  function arm(cx, cy, dx, dy, px, py, t, length) {
    const halfT = t / 2;
    const tipX = cx + dx * length;
    const tipY = cy + dy * length;
    return [
      [cx + px * halfT, cy + py * halfT],
      [tipX + px * halfT, tipY + py * halfT],
      [tipX - px * halfT, tipY - py * halfT],
      [cx - px * halfT, cy - py * halfT],
    ];
  }

  /**
   * Compute the chevron silhouette arms.
   * shape: 'chevron' (^), 'double' (X / energy mark), 'k' (>>), 'arrow' (>)
   * armAngle: degrees of arm tilt from vertical (0 = bars straight up)
   * armThickness: perpendicular thickness of each arm
   * balance: -1..1 — asymmetrises left vs right thickness
   */
  function chevronArms({ shape, armAngle, armThickness, balance, armLength }) {
    const cx = VIEW / 2, cy = VIEW / 2;
    const length = armLength != null ? armLength : VIEW * 0.46;
    const a = (armAngle * Math.PI) / 180;
    const sin = Math.sin(a), cos = Math.cos(a);

    // Left arm direction: up-left
    const dLx = -sin, dLy = -cos;
    // Right arm direction: up-right
    const dRx =  sin, dRy = -cos;
    // Perpendiculars (rotated 90° ccw of direction)
    const pLx = -dLy, pLy = dLx;
    const pRx = -dRy, pRy = dRx;

    // Balance distributes thickness L/R. Always preserve total mass.
    const tL = armThickness * (1 + balance * 0.45);
    const tR = armThickness * (1 - balance * 0.45);

    const arms = [];
    if (shape === 'arrow') {
      // chevron > pointing right: two arms going right-up and right-down from center-left
      const ox = cx - length * 0.25; // shift center-left so it points right
      arms.push(arm(ox, cy,  cos,  sin, -sin,  cos, tL, length)); // up-right
      arms.push(arm(ox, cy,  cos, -sin,  sin,  cos, tR, length)); // down-right
      return { arms, type: shape };
    }

    if (shape === 'k') {
      // Real K: vertical bar on left + two diagonals fanning right from the bar's middle
      const barX = cx - length * 0.5;
      const halfBar = armThickness / 2;
      const barH = length * 1.95; // full vertical
      arms.push([
        [barX - halfBar, cy - barH / 2],
        [barX + halfBar, cy - barH / 2],
        [barX + halfBar, cy + barH / 2],
        [barX - halfBar, cy + barH / 2],
      ]);
      // up-right diagonal from bar
      arms.push(arm(barX + halfBar, cy,  sin, -cos, -(-cos),  sin, tR, length));
      // down-right diagonal from bar
      arms.push(arm(barX + halfBar, cy,  sin,  cos, -(cos),  sin, tL, length));
      return { arms, type: shape };
    }

    // Top chevron
    arms.push(arm(cx, cy, dLx, dLy, pLx, pLy, tL, length));
    arms.push(arm(cx, cy, dRx, dRy, pRx, pRy, tR, length));

    if (shape === 'double' || shape === 'k') {
      // Mirror across horizontal: bottom chevron
      const dLx2 = -dLx, dLy2 = -dLy;
      const dRx2 = -dRx, dRy2 = -dRy;
      const pLx2 = -dLy2, pLy2 = dLx2;
      const pRx2 = -dRy2, pRy2 = dRx2;
      arms.push(arm(cx, cy, dLx2, dLy2, pLx2, pLy2, tL, length));
      arms.push(arm(cx, cy, dRx2, dRy2, pRx2, pRy2, tR, length));
    }

    return { arms, type: shape };
  }

  /**
   * Build N diagonal stripe polygons that cover the entire viewBox.
   * angle: degrees (stripe direction)
   * width: stripe thickness (perpendicular to direction)
   * spacing: gap between stripes
   * displacement: phase shift along perpendicular axis (px units)
   */
  function stripes({ angle, width, spacing, displacement }) {
    const a = (angle * Math.PI) / 180;
    const c = Math.cos(a), s = Math.sin(a);
    const cx = VIEW / 2, cy = VIEW / 2;

    // perpendicular axis
    const px = -s, py = c;
    const len = VIEW * 2.4;       // long enough to overshoot mask
    const extent = VIEW * 1.4;    // half perpendicular coverage

    const totalW = Math.max(0.5, width + spacing);
    // Wrap displacement into [-extent, extent] phase so motion loops cleanly
    let phase = displacement % totalW;
    if (phase < 0) phase += totalW;

    const polys = [];
    const halfL = len / 2;
    const halfW = width / 2;

    for (let off = -extent + phase; off < extent; off += totalW) {
      const ox = cx + off * px;
      const oy = cy + off * py;
      polys.push([
        [ox - c * halfL + px * halfW, oy - s * halfL + py * halfW],
        [ox + c * halfL + px * halfW, oy + s * halfL + py * halfW],
        [ox + c * halfL - px * halfW, oy + s * halfL - py * halfW],
        [ox - c * halfL - px * halfW, oy - s * halfL - py * halfW],
      ]);
    }
    return polys;
  }

  function polyToPath(poly) {
    return (
      'M ' + poly.map((p, i) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(i => i === 0 ? '' : ' L ')
    );
  }
  // Safer polygon path build (above .map index trick was wrong)
  function polyToD(poly) {
    let d = '';
    for (let i = 0; i < poly.length; i++) {
      d += (i === 0 ? 'M ' : 'L ') + poly[i][0].toFixed(2) + ' ' + poly[i][1].toFixed(2) + ' ';
    }
    return d + 'Z';
  }
  function polyToPoints(poly) {
    return poly.map(p => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(' ');
  }

  window.Geometry = {
    VIEW,
    chevronArms,
    stripes,
    polyToD,
    polyToPoints,
  };
})();
