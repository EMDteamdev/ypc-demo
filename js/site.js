(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Barre du haut et dock mobile */
  const barre = $('#barre'), dock = $('#dock'), estimation = $('#estimation');
  const surDefile = () => {
    barre.classList.toggle('pleine', scrollY > 40);
    const r = estimation.getBoundingClientRect();
    const dansForm = r.top < innerHeight * 0.7 && r.bottom > innerHeight * 0.3;
    dock.classList.toggle('visible', scrollY > innerHeight * 0.6 && !dansForm);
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
          .setView(large ? [45.5, -76.6] : [45.5, -72.2], large ? 6 : 5);
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 12, attribution: 'Imagerie © Esri, Maxar, Earthstar Geographics' }).addTo(m);
        const cuivre = getComputedStyle(document.documentElement).getPropertyValue('--or').trim();
        [['Québec', [47.2, -72.4]], ['Ontario', [44.5, -77.9]], ['Nouvelle-Angleterre', [44.0, -70.6]]].forEach(([nom, p]) => {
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

  /* Demande de prix par étapes */
  const SERVICES = {
    'Transport général': { q: 'Quel genre de chargement?', court: 'votre transport', trajet: true,
      opts: ['Chargement complet', 'Chargement partiel', 'Plateforme', 'Vrac', 'Surdimensionné ou machinerie'] },
    'Transport de bois': { q: 'Quel transport de bois?', court: 'votre bois', trajet: true,
      opts: ['Bois en longueur', 'Livraison au Québec', 'Livraison aux États-Unis'] },
    'Coupe de bois': { q: 'Quels travaux en forêt?', court: 'vos travaux en forêt', trajet: false, lieu: 'Où se trouve le terrain?',
      opts: ['Coupe sélective', 'Chemin forestier', 'Pont', 'Entretien de chemin'] },
    'Mécanique': { q: "Qu'est-ce qu'on répare?", court: 'votre réparation', trajet: false, lieu: "D'où venez-vous?",
      opts: ['Camion lourd', 'Remorque', 'Machinerie lourde', 'Soudure'] }
  };
  const INCERTAIN = 'À voir ensemble';
  const form = $('#form');
  const etat = { service: '', img: '', details: [], quand: '' };
  let etape = 1;
  const suivant = $('#suivant'), retour = $('#retour'), mention = $('#mention');
  const barres = $$('.progres i', form);
  const boiteDetails = $('#details');
  const txt = (id, v, vide) => { const el = $(id); el.textContent = v || vide; el.classList.toggle('vide', !v); };

  function trajet() {
    const d = $('#depart').value.trim(), a = $('#arrivee').value.trim();
    const s = SERVICES[etat.service];
    if (s && !s.trajet) return d;
    return d && a ? `${d} → ${a}` : d ? `De ${d}` : a ? `Vers ${a}` : '';
  }

  function poseDetails() {
    const s = SERVICES[etat.service]; if (!s) return;
    boiteDetails.innerHTML = [...s.opts, INCERTAIN].map(o =>
      `<button type="button" class="tuile sans" aria-pressed="${etat.details.includes(o)}" data-valeur="${o}"><span>${o === INCERTAIN ? 'Je ne sais pas encore, on regarde ça ensemble' : o}</span><i class="coche"></i></button>`).join('');
    $('#titre-2').textContent = s.q;
    $('#titre-3').textContent = s.trajet ? "D'où à où, et pour quand?" : `${s.lieu} Et pour quand?`;
    $('#l-depart').textContent = s.trajet ? 'Départ' : 'Ville ou municipalité';
    $('#c-arrivee').hidden = !s.trajet;
    $('#c-arrivee').style.display = s.trajet ? '' : 'none';
    $('#depart').placeholder = s.trajet ? 'Saint-Georges' : etat.service === 'Coupe de bois' ? 'Jackman, Maine' : 'Saint-Georges';
    $('#rt-trajet').textContent = s.trajet ? 'Trajet' : 'Lieu';
  }

  function majRecap() {
    txt('#r-service', etat.service, 'À choisir');
    txt('#r-details', etat.details.join(' · '), 'À choisir');
    txt('#r-trajet', trajet(), 'À préciser');
    txt('#r-quand', etat.quand, 'À préciser');
    const ap = $('#apercu');
    if (etat.img && ap.dataset.img !== etat.img) { ap.dataset.img = etat.img; ap.innerHTML = `<img src="${etat.img}" alt="">`; }
  }

  const valide = () => etape === 1 ? !!etat.service : etape === 2 ? etat.details.length > 0 : true;

  function affiche() {
    $$('.etape', form).forEach(e => e.classList.toggle('active', +e.dataset.etape === etape));
    barres.forEach((b, i) => b.classList.toggle('fait', i < etape));
    retour.hidden = etape === 1;
    mention.hidden = etape !== 4;
    suivant.firstChild.textContent = etape === 4 ? 'Envoyer ma demande ' : 'Continuer ';
    suivant.disabled = !valide();
    majRecap();
  }

  function choisirService(valeur) {
    if (!SERVICES[valeur]) return;
    if (etat.service !== valeur) etat.details = [];
    etat.service = valeur;
    $$('[data-groupe="service"] .tuile', form).forEach(t => {
      const moi = t.dataset.valeur === valeur;
      t.setAttribute('aria-pressed', moi);
      if (moi) etat.img = t.dataset.img;
    });
    poseDetails();
  }

  function basculeDetail(valeur, forcer) {
    const a = etat.details.includes(valeur);
    if (valeur === INCERTAIN) etat.details = a && !forcer ? [] : [INCERTAIN];
    else {
      etat.details = etat.details.filter(d => d !== INCERTAIN);
      if (a && !forcer) etat.details = etat.details.filter(d => d !== valeur);
      else if (!a) etat.details.push(valeur);
    }
    poseDetails();
  }

  form.addEventListener('click', e => {
    const t = e.target.closest('.tuile'); if (!t) return;
    const g = t.closest('.tuiles').dataset.groupe;
    if (g === 'service') {
      choisirService(t.dataset.valeur); affiche();
      if (!reduit) setTimeout(() => { if (etape === 1) aller(2); }, 380);
      return;
    }
    if (g === 'details') basculeDetail(t.dataset.valeur);
    if (g === 'quand') {
      etat.quand = t.dataset.valeur;
      $$('[data-groupe="quand"] .tuile', form).forEach(x => x.setAttribute('aria-pressed', x === t));
    }
    affiche();
  });
  ['#depart', '#arrivee'].forEach(id => $(id).addEventListener('input', majRecap));

  function aller(n) {
    etape = n; affiche();
    const r = form.getBoundingClientRect();
    if (r.top < 70 || r.top > innerHeight * 0.5) scrollTo({ top: scrollY + r.top - 90, behavior: reduit ? 'auto' : 'smooth' });
  }

  const champOk = () => {
    let ok = true;
    const test = (id, f) => { const i = $(id); const bon = f(i.value.trim()); i.closest('.champ').classList.toggle('invalide', !bon); if (!bon && ok) i.focus(); ok = ok && bon; };
    test('#nom', v => v.length > 1);
    test('#tel', v => v.replace(/\D/g, '').length >= 10);
    test('#courriel', v => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v));
    return ok;
  };

  suivant.addEventListener('click', () => {
    if (etape < 4) return aller(etape + 1);
    if (!champOk()) return;
    suivant.disabled = true; suivant.firstChild.textContent = 'Envoi… ';
    setTimeout(() => {
      $$('.etape', form).forEach(e => e.classList.remove('active'));
      $('#nav-etapes').style.display = 'none'; mention.hidden = true;
      $('.progres', form).style.display = 'none';
      const prenom = $('#nom').value.trim().split(' ')[0];
      const t = trajet();
      $('#merci-texte').textContent = `Merci ${prenom}. Demande reçue pour ${SERVICES[etat.service].court}${t ? ' (' + t + ')' : ''}. On vous rappelle au ${$('#tel').value.trim()}.`;
      try { // démo : la demande s'affiche dans le tableau de bord (gestion/) de ce navigateur
        const W = JSON.parse(localStorage.getItem('ypc-web') || '[]');
        W.unshift({ id: 'w' + Date.now(), date: new Date().toISOString(), nom: $('#nom').value.trim(), tel: $('#tel').value.trim(), courriel: $('#courriel').value.trim(), ville: t, message: $('#note').value.trim(), secteur: etat.service, services: etat.details.slice(), details: [], debut: etat.quand, taille: $('#entreprise').value.trim() });
        localStorage.setItem('ypc-web', JSON.stringify(W.slice(0, 50)));
      } catch (e) {}
      $('#merci').classList.add('active');
      scrollTo({ top: scrollY + form.getBoundingClientRect().top - 90, behavior: reduit ? 'auto' : 'smooth' });
    }, 700);
  });
  retour.addEventListener('click', () => aller(etape - 1));
  $$('.champ input', form).forEach(i => i.addEventListener('input', () => i.closest('.champ').classList.remove('invalide')));

  /* Préremplissage depuis les services et les types de chargement */
  $$('[data-service]').forEach(a => a.addEventListener('click', () => {
    if ($('#merci').classList.contains('active')) return;
    choisirService(a.dataset.service);
    if (a.dataset.detail) basculeDetail(a.dataset.detail, true);
    etape = 2; affiche();
  }));

  affiche(); surDefile();
})();
