/* Interfaccia touch per telefoni (Android / iPhone).
   - in verticale i comandi vengono spostati sotto il riquadro di gioco;
   - in orizzontale restano sovrapposti in basso ma più piccoli.
   Il rilevamento usa lo user agent, come richiesto, e si aggiorna alla rotazione. */
(() => {
  'use strict';

  const ua = navigator.userAgent || '';
  const isPhone = /Android|iPhone|iPod/i.test(ua);
  if (!isPhone) return;

  const root = document.documentElement;
  root.classList.add('phone-touch');

  const mq = window.matchMedia ? window.matchMedia('(orientation: portrait)') : null;
  const isPortrait = () => (mq ? mq.matches : window.innerHeight >= window.innerWidth);

  let stage = null;
  let touch = null;

  const sync = () => {
    const portrait = isPortrait();
    root.classList.toggle('phone-portrait', portrait);
    root.classList.toggle('phone-landscape', !portrait);

    if (stage && touch) {
      if (portrait) {
        if (touch.previousElementSibling !== stage) {
          if (typeof stage.after === 'function') stage.after(touch);
          else stage.parentNode.insertBefore(touch, stage.nextSibling);
        }
      } else if (touch.parentElement !== stage) {
        stage.appendChild(touch);
      }
    }

    root.classList.add('touch-layout-ready');
  };

  const init = () => {
    stage = document.getElementById('stage');
    touch = document.getElementById('touch');
    sync();

    if (mq) {
      if (typeof mq.addEventListener === 'function') mq.addEventListener('change', sync);
      else if (typeof mq.addListener === 'function') mq.addListener(sync);
    }
    window.addEventListener('resize', sync, { passive: true });
    window.addEventListener('orientationchange', () => setTimeout(sync, 120));
  };

  // Applica subito la classe di orientamento (prima del body), così il CSS
  // nasconde i comandi finché non sono stati spostati nella posizione giusta.
  const portrait = isPortrait();
  root.classList.toggle('phone-portrait', portrait);
  root.classList.toggle('phone-landscape', !portrait);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
