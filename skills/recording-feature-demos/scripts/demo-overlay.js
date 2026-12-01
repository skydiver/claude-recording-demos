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
