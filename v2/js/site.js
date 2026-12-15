(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Barre du haut et dock mobile */
  const barre = $('#barre'), dock = $('#dock'), joindre = $('#joindre');
  const surDefile = () => {
    barre.classList.toggle('pleine', scrollY > 40);
    const r = joindre.getBoundingClientRect();
    const dansJoindre = r.top < innerHeight * 0.7 && r.bottom > innerHeight * 0.3;
    dock.classList.toggle('visible', scrollY > innerHeight * 0.6 && !dansJoindre);
    majAnnee();
  };
  addEventListener('scroll', surDefile, { passive: true });

  /* Menu mobile */
  const tiroir = $('#tiroir'), ouvrir = $('#ouvrir-menu');
  const menu = (etat) => {
    tiroir.classList.toggle('ouvert', etat);
    tiroir.setAttribute('aria-hidden', !etat);
    ouvrir.setAttribute('aria-expanded', etat);
    document.body.style.overflow = etat ? 'hidden' : '';
    if (etat) $('#fermer-menu').focus();
  };
  ouvrir.addEventListener('click', () => menu(true));
  $('#fermer-menu').addEventListener('click', () => { menu(false); ouvrir.focus(); });
  $$('a', tiroir).forEach(a => a.addEventListener('click', () => menu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && tiroir.classList.contains('ouvert')) menu(false); });

  /* Vidéos du héros : elles jouent l'une après l'autre, avec un fondu, sans lien au défilement */
  const fond = $('#heros-fond');
  if (fond) {
    const clips = ['cour', 'foret', 'hiver'];
    const petit = innerWidth < 760;
    fond.style.backgroundImage = 'url(img/v-cour.jpg)';
    if (!reduit) {
      const vids = [0, 1].map(() => {
        const v = document.createElement('video');
        v.muted = true; v.playsInline = true; v.preload = 'none';
        v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
        fond.appendChild(v); return v;
      });
      let i = 0, actif = 0;
      const joue = () => {
        const v = vids[actif], autre = vids[1 - actif];
        v.src = `video/v-${clips[i]}${petit ? '-m' : ''}.mp4`;
        v.onended = () => { i = (i + 1) % clips.length; actif = 1 - actif; joue(); };
        v.play().then(() => { v.classList.add('on'); autre.classList.remove('on'); }).catch(() => {});
      };
      joue();
    }
  }

  /* Révélations */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('vu'); io.unobserve(e.target); }
  }), { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });
  $$('.rev,.rev-img').forEach(el => io.observe(el));

  /* 1980 qui se remplit */
  const annee = $('#annee');
  function majAnnee() {
    if (!annee) return;
    const r = annee.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (innerHeight * 0.92 - r.top) / (innerHeight * 0.55)));
    annee.style.setProperty('--rempli', (reduit ? 100 : p * 100) + '%');
  }

  /* Carte du territoire (chargée seulement à l'approche) */
  const carte = $('#carte');
  if (carte) {
    const voir = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return;
      voir.disconnect();
      const s = document.createElement('script');
      s.src = 'vendor/leaflet.js';
      s.onload = () => {
        const base = [46.151, -70.665];
        const large = innerWidth >= 940;
        const m = L.map(carte, { scrollWheelZoom: false, dragging: !('ontouchstart' in window), zoomControl: large, attributionControl: true })
          .setView(large ? [45.5, -76.6] : [45.5, -73.6], large ? 6 : 5);
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 12, attribution: 'Imagerie © Esri, Maxar, Earthstar Geographics' }).addTo(m);
        const cuivre = getComputedStyle(document.documentElement).getPropertyValue('--or').trim();
        [['Québec', [47.2, -72.4]], ['Ontario', [44.5, -77.9]]].forEach(([nom, p]) => {
          const mid = [(base[0] + p[0]) / 2 + 0.45, (base[1] + p[1]) / 2];
          const pts = [];
          for (let t = 0; t <= 1.001; t += 0.05) pts.push([
            (1 - t) * (1 - t) * base[0] + 2 * (1 - t) * t * mid[0] + t * t * p[0],
            (1 - t) * (1 - t) * base[1] + 2 * (1 - t) * t * mid[1] + t * t * p[1]]);
          L.polyline(pts.slice(0, -2), { color: cuivre, weight: 2.5, opacity: .9, dashArray: '2 9', lineCap: 'round' }).addTo(m);
          L.marker(p, { interactive: false, icon: L.divIcon({ className: 'zone', html: `<span>${nom}</span>`, iconSize: [0, 0] }) }).addTo(m);
        });
        L.marker(base, { title: 'YPC, Saint-Georges', icon: L.divIcon({ className: 'port', html: '<i></i><b>Saint-Georges</b>', iconSize: [0, 0] }) }).addTo(m);
      };
      document.body.appendChild(s);
    }, { rootMargin: '500px' });
    voir.observe(carte);
  }

  /* Fiches de transport : le bouton Précédent du téléphone ferme la fiche */
  let fiche = null, source = null, hauteur = 0;
  const replace = () => scrollTo({ top: hauteur, behavior: 'instant' });
  const ferme = () => { if (!fiche) return; fiche.close(); fiche = null; document.documentElement.classList.remove('fige'); if (source) source.focus({ preventScroll: true }); replace(); requestAnimationFrame(replace); setTimeout(() => { replace(); history.scrollRestoration = 'auto'; }, 60); };
  $$('[data-fiche]').forEach(b => b.addEventListener('click', () => {
    source = b; hauteur = scrollY; history.scrollRestoration = 'manual'; fiche = $('#fiche-' + b.dataset.fiche);
    fiche.showModal(); $('.defile', fiche).scrollTop = 0;
    document.documentElement.classList.add('fige');
    history.pushState({ fiche: 1 }, '');
  }));
  addEventListener('popstate', ferme);
  $$('.fiche-t').forEach(d => {
    d.addEventListener('cancel', e => { e.preventDefault(); history.back(); });
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('.fermer-fiche')) history.back(); });
  });

  surDefile();
})();
