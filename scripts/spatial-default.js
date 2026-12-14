// Start the preferred spatial presentation once its existing viewport is visible.
// A caller's manual choice or page lifecycle can cancel before any scene request.
export function whenSpatialVisible(element, activate) {
  let canceled = false;
  let observer;
  let frame;
  const cancel = () => {
    canceled = true;
    observer?.disconnect();
    if (frame !== undefined) cancelAnimationFrame(frame);
  };
  const start = () => {
    if (canceled) return;
    cancel();
    activate();
  };
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting && entry.intersectionRatio > 0)) start();
    });
    observer.observe(element);
  } else frame = requestAnimationFrame(start);
  return cancel;
}
