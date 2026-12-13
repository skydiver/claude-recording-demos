() => {
  if (document.getElementById('__demo-caption')) return 'demo overlay already installed';

  // Inline styles + Web Animations API instead of a <style> tag, so strict CSP pages can't block it
  const caption = document.createElement('div');
  caption.id = '__demo-caption';
  Object.assign(caption.style, {
    position: 'fixed', left: '50%', bottom: '32px', transform: 'translateX(-50%)', maxWidth: '80%',
    padding: '10px 22px', borderRadius: '10px', background: 'rgba(17, 17, 17, 0.85)', color: '#fff',
    font: '600 22px/1.35 system-ui, -apple-system, sans-serif', textAlign: 'center',
    zIndex: '2147483647', pointerEvents: 'none', opacity: '0', transition: 'opacity 0.25s',
  });
  document.body.appendChild(caption);

  // CDP screencasts don't render the cursor, so mark every click with an expanding ring
  document.addEventListener('mousedown', event => {
    const ring = document.createElement('div');
    Object.assign(ring.style, {
      position: 'fixed', left: `${event.clientX - 18}px`, top: `${event.clientY - 18}px`,
      width: '36px', height: '36px', border: '3px solid #ff3b30', borderRadius: '50%',
      zIndex: '2147483647', pointerEvents: 'none',
    });
    document.body.appendChild(ring);
    ring
      .animate([{ transform: 'scale(0.4)', opacity: 1 }, { transform: 'scale(1.6)', opacity: 0 }], { duration: 800, easing: 'ease-out' })
      .finished.then(() => ring.remove());
  }, true);

  const hold = ms => new Promise(resolve => setTimeout(resolve, ms));

  // Red box around one or more elements (one box spanning all of them), for regions worth attention.
  // Re-measured every frame so it follows scrolling, layout shifts and inner scroll containers.
  const highlights = new Set();
  const HIGHLIGHT_PADDING = 8;
  const drawHighlight = (box, targets) => {
    if (!box.isConnected) return;
    const rects = targets.filter(el => el.isConnected).map(el => el.getBoundingClientRect());
    if (rects.length) {
      const left = Math.min(...rects.map(r => r.left)) - HIGHLIGHT_PADDING;
      const top = Math.min(...rects.map(r => r.top)) - HIGHLIGHT_PADDING;
      const right = Math.max(...rects.map(r => r.right)) + HIGHLIGHT_PADDING;
      const bottom = Math.max(...rects.map(r => r.bottom)) + HIGHLIGHT_PADDING;
      Object.assign(box.style, {
        left: `${left}px`, top: `${top}px`, width: `${right - left}px`, height: `${bottom - top}px`,
      });
    }
    requestAnimationFrame(() => drawHighlight(box, targets));
  };
  const removeHighlight = box => {
    if (!highlights.delete(box)) return Promise.resolve();
    box.style.opacity = '0';
    return hold(250).then(() => box.remove());
  };
  let startedAt = performance.now();
  let log = [];

  window.__demo = {
    // Set (or clear with '') the caption, then resolve after `ms` so one call covers caption + hold
    caption: (text, ms = 0) => {
      caption.textContent = text;
      caption.style.opacity = text ? '1' : '0';
      if (text) log.push({ text, offsetMs: Math.round(performance.now() - startedAt) });
      return hold(ms).then(() => `caption: ${text || '(cleared)'}`);
    },
    position: where => {
      caption.style.top = where === 'top' ? '32px' : 'auto';
      caption.style.bottom = where === 'top' ? 'auto' : '32px';
    },
    hold: ms => hold(ms).then(() => `held ${ms} ms`),
    // Box the given element(s): elements (evaluate_script args from uids) or CSS selectors, alone or in an
    // array. With ms, the box shows for ms then fades out; without it, the box stays until clearHighlights().
    highlight: (targets, ms = 0) => {
      const elements = (Array.isArray(targets) ? targets : [targets])
        .flatMap(target => (typeof target === 'string' ? [...document.querySelectorAll(target)] : [target]))
        .filter(el => el instanceof Element);
      if (!elements.length) return Promise.reject(new Error('highlight: no elements found (pass uids as args, or CSS selectors)'));
      const box = document.createElement('div');
      Object.assign(box.style, {
        position: 'fixed', border: '3px solid #ff3b30', borderRadius: '6px', boxSizing: 'border-box',
        zIndex: '2147483646', pointerEvents: 'none', opacity: '0', transition: 'opacity 0.25s',
      });
      document.body.appendChild(box);
      highlights.add(box);
      drawHighlight(box, elements);
      requestAnimationFrame(() => { box.style.opacity = '1'; });
      if (!ms) return Promise.resolve(`highlighted ${elements.length} element(s) until cleared`);
      return hold(ms).then(() => removeHighlight(box)).then(() => `highlighted ${elements.length} element(s) for ${ms} ms`);
    },
    clearHighlights: () => Promise.all([...highlights].map(removeHighlight)).then(() => 'highlights cleared'),
    // Call right after screencast_start: caption offsets become relative to the video start
    mark: () => {
      startedAt = performance.now();
      log = caption.textContent ? [{ text: caption.textContent, offsetMs: 0 }] : [];
      return 'marked';
    },
    timings: () => log,
  };

  return 'demo overlay installed';
}
