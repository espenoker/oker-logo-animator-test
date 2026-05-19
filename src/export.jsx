/* ============================================================
   export.jsx
   SVG / PNG / WebM export utilities.
   ============================================================ */

(function () {
  function serializeSvg(svgEl, { transparent, exportSize }) {
    // Clone so we can mutate freely
    const clone = svgEl.cloneNode(true);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
    clone.setAttribute('width', exportSize);
    clone.setAttribute('height', exportSize);
    if (transparent) {
      // Remove first child <rect> which is the bg fill
      const firstRect = clone.querySelector('rect');
      if (firstRect) firstRect.remove();
    }
    const xml = new XMLSerializer().serializeToString(clone);
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + xml;
  }

  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function svgToBlob(svgEl, opts) {
    const xml = serializeSvg(svgEl, opts);
    return new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
  }

  function rasterizeSvg(svgEl, size, transparent) {
    return new Promise((resolve, reject) => {
      const xml = serializeSvg(svgEl, { transparent, exportSize: size });
      const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, size, size);
        URL.revokeObjectURL(url);
        resolve(canvas);
      };
      img.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
      img.src = url;
    });
  }

  async function exportSVG(svgEl, opts) {
    const blob = svgToBlob(svgEl, opts);
    download(blob, `kinetic-mark-${Date.now()}.svg`);
  }

  async function exportPNG(svgEl, opts) {
    const canvas = await rasterizeSvg(svgEl, opts.exportSize, opts.transparent);
    await new Promise(res => {
      canvas.toBlob(b => { download(b, `kinetic-mark-${Date.now()}.png`); res(); }, 'image/png');
    });
  }

  /**
   * Record one loop to WebM by capturing the live SVG into a canvas
   * each frame via XMLSerializer + Image, then MediaRecorder over the
   * canvas captureStream.
   */
  async function exportWebM(svgEl, opts, onProgress) {
    const { exportSize, exportFps, loopDuration, transparent } = opts;
    const totalFrames = Math.max(2, Math.round(exportFps * loopDuration));
    const canvas = document.createElement('canvas');
    canvas.width = exportSize;
    canvas.height = exportSize;
    const ctx = canvas.getContext('2d');

    if (typeof canvas.captureStream !== 'function') {
      throw new Error('captureStream not supported');
    }
    const stream = canvas.captureStream(exportFps);
    const mimeCandidates = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    let mimeType = '';
    for (const m of mimeCandidates) {
      if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) { mimeType = m; break; }
    }
    if (!mimeType) throw new Error('MediaRecorder webm not supported');

    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8_000_000 });
    const chunks = [];
    recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    const done = new Promise(res => { recorder.onstop = () => res(); });

    recorder.start();

    const frameDurMs = 1000 / exportFps;
    for (let i = 0; i < totalFrames; i++) {
      const t0 = performance.now();
      const xml = serializeSvg(svgEl, { transparent, exportSize });
      const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          ctx.clearRect(0, 0, exportSize, exportSize);
          ctx.drawImage(img, 0, 0, exportSize, exportSize);
          URL.revokeObjectURL(url);
          resolve();
        };
        img.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
        img.src = url;
      });
      if (onProgress) onProgress((i + 1) / totalFrames);

      const elapsed = performance.now() - t0;
      const wait = Math.max(0, frameDurMs - elapsed);
      await new Promise(r => setTimeout(r, wait));
    }

    recorder.stop();
    await done;

    const blob = new Blob(chunks, { type: mimeType });
    download(blob, `kinetic-mark-${Date.now()}.webm`);
  }

  window.LogoExport = { exportSVG, exportPNG, exportWebM };
})();
