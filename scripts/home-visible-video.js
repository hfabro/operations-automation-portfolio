'use strict';

// Keep the two Home videos independent: loading, pause, errors, and motion preferences.
const motion = matchMedia('(prefers-reduced-motion: reduce)');
for (const feature of document.querySelectorAll('[data-visible-video]')) {
  const video = feature.querySelector('video[data-source]');
  const button = feature.querySelector('[data-video-toggle]');
  const picture = feature.querySelector('.teaser-screen img');
  const screen = feature.querySelector('.teaser-screen') || video;
  const title = feature.dataset.visibleVideo;
  if (!video || !button || !title) continue;
  let visible = false, intent = null, unavailable = false;
  video.muted = true;
  button.hidden = false;
  const label = () => {
    button.textContent = (video.paused ? 'Play ' : 'Pause ') + title;
    feature.classList.toggle('playing', !video.paused);
  };
  const play = () => {
    if (unavailable) return;
    if (!video.hasAttribute('src')) video.src = video.dataset.source;
    video.play().catch(label);
  };
  const reconcile = () => {
    if (document.hidden || !visible || intent === 'pause' || (motion.matches && intent !== 'play')) video.pause();
    else if (video.paused && !video.ended) play();
  };
  video.addEventListener('playing', () => {
    if (picture) picture.hidden = true;
    label();
  });
  for (const event of ['pause','ended']) video.addEventListener(event,label);
  video.addEventListener('error', () => {
    unavailable = true;
    if (picture) picture.hidden = false;
    button.hidden = true;
  });
  button.addEventListener('click', () => {
    if (video.paused) {
      intent = 'play';
      if (video.ended) video.currentTime = 0;
      play();
    } else {
      intent = 'pause';
      video.pause();
    }
  });
  document.addEventListener('visibilitychange', reconcile);
  motion.addEventListener('change', () => {
    if (intent === 'play') intent = null;
    reconcile();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.35;
      reconcile();
    }, {threshold:[0,0.35]}).observe(screen);
  }
}
