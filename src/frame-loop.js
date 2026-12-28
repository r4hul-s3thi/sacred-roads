// Some embedded browsers deliver a single animation callback per second
// even when the playing surface is visible and focused. Keep one native
// request outstanding, and drive the foreground game from a bounded timer
// only until the display clock recovers. Never run a hidden-tab game loop.
export function frameLoop(draw, canAnimate, host = window, doc = document) {
  const time = () => host.performance.now();
  let active = false,
    handle = 0,
    timer = 0,
    lastNative = 0,
    lastDraw = 0,
    fallback = false;
  const period = 1000 / 60,
    stall = 220;
  const eligible = () => active && !doc.hidden && doc.hasFocus() && canAnimate();
  function clear() {
    host.clearTimeout(timer);
    timer = 0;
  }
  function watch() {
    if (!eligible()) {
      fallback = false;
      return;
    }
    const now = time();
    if (now - lastNative >= stall || fallback) {
      fallback = true;
      if (now - lastDraw > period - 1) {
        lastDraw = now;
        draw(now, true);
      }
    }
    if (eligible())
      timer = host.setTimeout(
        watch,
        Math.max(1, Math.round((fallback ? lastDraw + period : lastNative + stall) - time()))
      );
  }
  function frame() {
    if (!active || doc.hidden) return;
    const now = time();
    if (!eligible() || now - lastNative < 95) fallback = false;
    lastNative = now;
    if (!fallback || now - lastDraw >= period - 1) {
      lastDraw = now;
      draw(now, fallback);
    }
    if (!active) return;
    handle = host.requestAnimationFrame(frame);
    if (!fallback) {
      clear();
      if (eligible()) timer = host.setTimeout(watch, stall);
    }
  }
  function stop() {
    active = false;
    fallback = false;
    host.cancelAnimationFrame(handle);
    clear();
  }
  function start() {
    stop();
    if (doc.hidden) return;
    active = true;
    lastDraw = lastNative = time();
    handle = host.requestAnimationFrame(frame);
    if (eligible()) timer = host.setTimeout(watch, stall);
  }
  return { start, stop };
}
