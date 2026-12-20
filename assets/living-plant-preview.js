
'use strict';
const figure = document.querySelector('.living-teaser');
if (figure) {
  const video = figure.querySelector('video');
  const toggle = figure.querySelector('button');
  const poster = figure.querySelector('img');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let inView = false;
  let preference = null;
  let unavailable = false;
  video.muted = true;
  toggle.hidden = false;
  const label = () => { toggle.textContent = video.paused ? 'Play preview' : 'Pause preview'; };
  const requestPlay = () => {
    if (unavailable) return;
    if (!video.hasAttribute('src')) video.src = video.dataset.source;
    video.play().catch(() => label());
  };
  const reconcile = () => {
    if (document.hidden || !inView || preference === 'pause' || (motion.matches && preference !== 'play')) video.pause();
    else requestPlay();
  };
  video.addEventListener('playing', () => { poster.hidden = true; label(); });
  video.addEventListener('pause', label);
  video.addEventListener('error', () => {
    unavailable = true;
    poster.hidden = false;
    toggle.hidden = true;
  });
  toggle.addEventListener('click', () => {
    if (video.paused) { preference = 'play'; requestPlay(); }
    else { preference = 'pause'; video.pause(); }
  });
  document.addEventListener('visibilitychange', reconcile);
  motion.addEventListener('change', () => { preference = null; reconcile(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= 0.35;
      reconcile();
    }, { threshold: [0, 0.35] }).observe(figure.querySelector('.teaser-screen'));
  }
}
