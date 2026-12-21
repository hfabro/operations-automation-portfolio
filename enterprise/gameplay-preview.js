// Standalone overview only. Other connected documents keep their existing media policy.
const source = new URL('../assets/showcase/living-plant-preview.mp4', import.meta.url);
class AsterGameplayPreview extends HTMLElement {
  connectedCallback() {
    if (this.cleanup) return;
    const screen = this.querySelector('.enterprise-preview-screen');
    const poster = this.querySelector('img');
    const video = this.querySelector('video');
    const button = this.querySelector('button');
    if (!screen || !poster || !video || !button) return;
    const events = new AbortController();
    const { signal } = events;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let inView = false, preference = null, failed = false;
    const label = () => { button.textContent = video.paused ? 'Play preview' : 'Pause preview'; };
    const play = () => {
      if (failed || signal.aborted) return;
      if (!video.hasAttribute('src')) video.src = source.href;
      video.play().catch(() => { if (!signal.aborted) label(); });
    };
    const reconcile = () => {
      if (document.hidden || !inView || preference === 'pause' || (motion.matches && preference !== 'play')) video.pause();
      else play();
    };
    video.muted = true;
    button.hidden = false;
    video.addEventListener('playing', () => { poster.hidden = true; label(); }, { signal });
    video.addEventListener('pause', label, { signal });
    video.addEventListener('error', () => {
      failed = true;
      poster.hidden = false;
      button.hidden = true;
    }, { signal });
    button.addEventListener('click', () => {
      if (video.paused) { preference = 'play'; play(); }
      else { preference = 'pause'; video.pause(); }
    }, { signal });
    motion.addEventListener('change', () => { preference = null; reconcile(); }, { signal });
    document.addEventListener('visibilitychange', reconcile, { signal });
    window.addEventListener('pagehide', () => video.pause(), { signal });
    window.addEventListener('pageshow', reconcile, { signal });
    const observer = 'IntersectionObserver' in window ? new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= .35;
      reconcile();
    }, { threshold: [0, .35] }) : null;
    observer?.observe(screen);
    this.cleanup = () => {
      events.abort();
      observer?.disconnect();
      video.pause();
      video.removeAttribute('src');
      video.load();
      button.hidden = true;
      poster.hidden = false;
      label();
    };
  }
  disconnectedCallback() { this.cleanup?.(); this.cleanup = null; }
}
customElements.define('aster-gameplay-preview', AsterGameplayPreview);
