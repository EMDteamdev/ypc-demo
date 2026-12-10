/* Groupe YPC — mini tableau de bord (démo), repris de Gypse 2 Rives.
   Données fictives enregistrées dans ce navigateur (localStorage). Les demandes envoyées par le formulaire
   du site (clé « ypc-web ») sont importées ici au chargement. Aucun serveur, aucun envoi réel. */
(() => {
  const KEY = 'ypc-crm-v1', WEB = 'ypc-web';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => new Intl.NumberFormat('fr-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(n || 0);
  const H = 36e5, D = 864e5, now = () => Date.now();
  const uid = p => p + Math.random().toString(36).slice(2, 9);
  const AR = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
  const X = '<svg width="16" height="16" viewBox="0 0 18 18" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 4l10 10M14 4L4 14"/></svg>';
  const L = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M13 8H3M7 4L3 8l4 4"/></svg>';

  const STAGES = [
    { id: 'qualifier', name: 'À qualifier' }, { id: 'visite', name: 'Prix à préparer' }, { id: 'soumission', name: 'Prix envoyé' },
    { id: 'nego', name: 'Négociation' }, { id: 'gagne', name: 'Gagné' }, { id: 'perdu', name: 'Perdu' }];
  const ST = { nouvelle: 'Nouvelle', rappeler: 'À rappeler', convertie: 'Convertie', archivee: 'Archivée' };
  const SECTEURS = ['Transport général', 'Transport de bois', 'Coupe de bois', 'Mécanique'];

  const ago = t => {
    const d = now() - t;
    if (d < H) return `il y a ${Math.max(1, Math.round(d / 6e4))} min`;
    if (d < D) return `il y a ${Math.round(d / H)} h`;
    if (d < 2 * D) return 'hier';
    if (d < 14 * D) return `il y a ${Math.floor(d / D)} jours`;
    return new Date(t).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' });
  };
  const day = iso => iso ? new Date(iso + 'T12:00').toLocaleDateString('fr-CA', { weekday: 'short', day: 'numeric', month: 'short' }) : '';
  const isoIn = n => new Date(now() + n * D).toISOString().slice(0, 10);

  /* ---------- Données fictives de départ ---------- */
  const seed = () => {
    const t = now();
    const leads = [
      { nom: 'Stéphane Giguère', tel: '418 555-0142', courriel: 's.giguere@exemple.ca', ville: 'Saint-Georges → Bangor, Maine', secteur: 'Transport général', services: ['Chargement complet', 'Plateforme'], details: [], debut: 'Cette semaine', taille: 'Structures Exemple inc.', message: 'Poutrelles d’acier, 44 000 lb, 48 pieds. Chargement à notre usine mardi matin.', statut: 'nouvelle', date: t - 2 * H },
      { nom: 'Scierie du Lac (démo)', tel: '418 555-0188', courriel: 'achats@scierie-exemple.ca', ville: 'Jackman, Maine → Saint-Côme-Linière', secteur: 'Transport de bois', services: ['Bois en longueur', 'Livraison au Québec'], details: [], debut: 'Dès que possible', taille: 'Scierie du Lac', message: 'Environ 12 voyages d’épinette à sortir avant le dégel.', statut: 'nouvelle', date: t - 7 * H },
      { nom: 'Jonathan Bérubé', tel: '418 555-0117', courriel: 'j.berube@exemple.ca', ville: 'Beauceville → Sudbury, Ontario', secteur: 'Transport général', services: ['Surdimensionné ou machinerie'], details: [], debut: 'Ce mois-ci', taille: 'Excavation Exemple', message: 'Pelle de 30 tonnes à déplacer, 11 pieds de large.', statut: 'nouvelle', date: t - 22 * H },
      { nom: 'Sophie Gagnon', tel: '418 555-0163', courriel: '', ville: 'Saint-Prosper', secteur: 'Mécanique', services: ['Camion lourd'], details: [], debut: 'Dès que possible', taille: '', message: 'Kenworth T800, fuite au turbo et inspection annuelle à faire.', statut: 'rappeler', date: t - 2 * D - 4 * H, notes: [{ d: t - 2 * D, txt: 'Message laissé sur la boîte vocale.' }] },
      { nom: 'Patrick Lemay', tel: '207 555-0129', courriel: 'p.lemay@exemple.com', ville: 'Greenville, Maine', secteur: 'Coupe de bois', services: ['Coupe sélective', 'Chemin forestier'], details: [], debut: 'Plus tard, je planifie', taille: '', message: 'Terrain privé de 240 acres, il faut refaire le chemin d’accès.', statut: 'rappeler', date: t - 3 * D, notes: [{ d: t - 3 * D + H, txt: 'Veut une visite du terrain au printemps.' }] },
      { nom: 'Matériaux Les Écluses (démo)', tel: '418 555-0105', courriel: 'logistique@materiaux-exemple.ca', ville: 'Saint-Georges → Toronto, Ontario', secteur: 'Transport général', services: ['Chargement partiel'], details: [], debut: 'Cette semaine', taille: 'Matériaux Les Écluses', message: '6 palettes de bardeaux, quai de chargement aux deux bouts.', statut: 'convertie', deal: 'd3', date: t - 4 * D },
      { nom: 'Julie Fortier', tel: '418 555-0151', courriel: 'julie.fortier@exemple.ca', ville: 'Saint-Martin', secteur: 'Mécanique', services: ['Remorque', 'Soudure'], details: [], debut: 'Ce mois-ci', taille: 'Transport Exemple', message: 'Remorque forestière 4 essieux, longeron fissuré.', statut: 'convertie', deal: 'd5', date: t - 6 * D },
      { nom: 'Marc-André Poulin', tel: '418 555-0194', courriel: '', ville: 'Charlesbourg → Lévis', secteur: 'Transport général', services: ['Chargement partiel'], details: [], debut: 'Plus tard, je planifie', taille: '', message: 'Un meuble à déplacer seulement.', statut: 'archivee', date: t - 9 * D, notes: [{ d: t - 8 * D, txt: 'Hors de notre créneau, référé ailleurs.' }] }
    ].map((l, i) => ({ id: 'l' + (i + 1), source: 'Site Web', notes: [], ...l }));
    const deals = [
      { id: 'd1', client: 'Scierie du Lac (démo)', titre: 'Contrat de transport de bois, saison d’hiver', ville: 'Maine → Beauce', secteur: 'Transport de bois', valeur: 86000, etape: 'nego', next: 'Rencontre pour ajuster le nombre de voyages', due: isoIn(1) },
      { id: 'd2', client: 'Structures Exemple inc.', titre: '8 chargements d’acier vers Bangor', ville: 'Saint-Georges → Bangor', secteur: 'Transport général', valeur: 21500, etape: 'soumission', next: 'Relancer pour le prix envoyé', due: isoIn(-1) },
      { id: 'd3', client: 'Matériaux Les Écluses (démo)', titre: 'Chargements partiels hebdomadaires vers Toronto', ville: 'Saint-Georges → Toronto', secteur: 'Transport général', valeur: 14800, etape: 'visite', next: 'Préparer le prix au voyage', due: isoIn(2), lead: 'l6' },
      { id: 'd4', client: 'Excavation Exemple', titre: 'Pelle de 30 tonnes sur fardier', ville: 'Beauceville → Sudbury', secteur: 'Transport général', valeur: 6200, etape: 'soumission', next: 'Attendre la réponse du client', due: isoIn(3) },
      { id: 'd5', client: 'Transport Exemple', titre: 'Réparation de longeron, remorque 4 essieux', ville: 'Atelier de Saint-Georges', secteur: 'Mécanique', valeur: 3400, etape: 'qualifier', next: 'Rappeler pour fixer le rendez-vous', due: isoIn(0), lead: 'l7' },
      { id: 'd6', client: 'Domaine Forestier Exemple', titre: 'Coupe sélective et chemin, 240 acres', ville: 'Greenville, Maine', secteur: 'Coupe de bois', valeur: 128000, etape: 'visite', next: 'Visite du terrain avec le propriétaire', due: isoIn(5) },
      { id: 'd7', client: 'Ferme du Rang 4 (démo)', titre: 'Transport d’une moissonneuse', ville: 'Saint-Elzéar → Rimouski', secteur: 'Transport général', valeur: 2800, etape: 'gagne', next: '', due: '', closed: t - 5 * D },
      { id: 'd8', client: 'Garage M. Bilodeau (démo)', titre: 'Entretien de flotte, 6 camions', ville: 'Atelier de Saint-Georges', secteur: 'Mécanique', valeur: 18600, etape: 'gagne', next: '', due: '', closed: t - 12 * D },
      { id: 'd9', client: 'Bois Exemple ltée', titre: 'Transport de bois vers le New Hampshire', ville: 'Lac-Mégantic → Berlin, NH', secteur: 'Transport de bois', valeur: 17400, etape: 'perdu', next: '', due: '', closed: t - 8 * D, raison: 'Le client a choisi un prix plus bas.' },
      { id: 'd10', client: 'Béton Exemple', titre: 'Vrac : gravier pour un chantier de 3 semaines', ville: 'Saint-Georges et environs', secteur: 'Transport général', valeur: 23900, etape: 'nego', next: 'Envoyer le prix à la tonne', due: isoIn(2) }
    ].map(d => ({ notes: [], created: t - 10 * D, ...d }));
    return { v: 1, leads, deals, imported: [] };
  };

  let S;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const load = () => {
    try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
    if (!S || S.v !== 1) { S = seed(); save(); }
    // Demandes réelles envoyées par le formulaire du site (démo, même navigateur)
    let web = [];
    try { web = JSON.parse(localStorage.getItem(WEB) || '[]'); } catch (e) {}
    let added = 0;
    web.slice().reverse().forEach(w => {
      if (S.imported.includes(w.id)) return;
      S.imported.push(w.id);
      S.leads.unshift({ id: uid('l'), source: 'Site Web', notes: [], statut: 'nouvelle', fresh: true, nom: w.nom || 'Sans nom', tel: w.tel || '', courriel: w.courriel || '', ville: w.ville || '', secteur: w.secteur || '', services: w.services || [], details: w.details || [], debut: w.debut || '', taille: w.taille || '', message: w.message || '', date: Date.parse(w.date) || now() });
      added++;
    });
    if (added) save();
    return added;
  };
  const added = load();

  /* ---------- Éléments communs ---------- */
  const toastEl = $('.toast');
  let tt;
  const toast = m => { toastEl.textContent = m; toastEl.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('on'), 2600); };
  const badges = () => { const n = S.leads.filter(l => l.statut === 'nouvelle').length; $$('[data-badge]').forEach(b => b.textContent = n || ''); };

  const scrim = $('.scrim'), drawer = $('.drawer');
  let lastFocus;
  const openDrawer = html => {
    lastFocus = document.activeElement;
    drawer.innerHTML = html; drawer.classList.add('on'); scrim.classList.add('on'); drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(() => { const f = $('h2', drawer); f && f.focus(); }, 60);
  };
  const closeDrawer = () => {
    drawer.classList.remove('on'); scrim.classList.remove('on'); drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = ''; if (location.hash) history.replaceState(null, '', location.pathname);
    lastFocus && lastFocus.focus && lastFocus.focus();
  };
  scrim.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && drawer.classList.contains('on')) closeDrawer(); });
  drawer.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeDrawer(); });

  const resetBtn = $('[data-reset]');
  resetBtn && resetBtn.addEventListener('click', () => {
    if (!resetBtn.dataset.armed) { resetBtn.dataset.armed = 1; resetBtn.textContent = 'Confirmer la réinitialisation'; setTimeout(() => { delete resetBtn.dataset.armed; resetBtn.textContent = 'Réinitialiser la démo'; }, 4000); return; }
    S = seed(); try { localStorage.removeItem(WEB); } catch (e) {} save(); location.reload();
  });

  const notesHtml = o => `<div class="blk"><h4>NOTES</h4><div class="notes">${(o.notes || []).length ? o.notes.slice().reverse().map(n => `<div class="note"><small>${esc(ago(n.d))}</small>${esc(n.txt)}</div>`).join('') : '<p class="note" style="color:var(--steel)">Aucune note pour l’instant.</p>'}</div>
    <form class="addnote" data-note><label class="sr" for="nt" style="position:absolute;left:-9999px">Ajouter une note</label><input id="nt" placeholder="Ajouter une note (appel, prix donné…)" autocomplete="off"><button class="btn btn-line btn-sm" type="submit">Ajouter</button></form></div>`;
  const bindNote = (o, rerender) => {
    const f = $('[data-note]', drawer); if (!f) return;
    f.addEventListener('submit', e => { e.preventDefault(); const i = $('input', f), v = i.value.trim(); if (!v) return i.focus(); (o.notes = o.notes || []).push({ d: now(), txt: v }); save(); rerender(); toast('Note ajoutée'); });
  };

  /* ---------- Fiche opportunité (création, conversion, modification) ---------- */
  const dealForm = (d, opts = {}) => {
    const isNew = !d.id;
    openDrawer(`<div class="dh"><div><h2 tabindex="-1">${isNew ? 'Nouvelle opportunité' : esc(d.client)}</h2><p>${isNew ? (opts.from ? 'Créée à partir de la demande du site Web.' : 'Ajoutez un projet au pipeline.') : `${esc(STAGES.find(s => s.id === d.etape).name)} · ${money(d.valeur)}`}</p></div><button class="icon-btn" data-close aria-label="Fermer">${X}</button></div>
      <form class="db" data-deal novalidate>
        <div class="field" data-req><label for="d-client">Client</label><input id="d-client" value="${esc(d.client)}" autocomplete="off"><span class="e">Indiquez le nom du client.</span></div>
        <div class="field"><label for="d-titre">Projet</label><input id="d-titre" value="${esc(d.titre)}" placeholder="Ex. : 8 chargements vers Bangor" autocomplete="off"></div>
        <div class="grid2"><div class="field"><label for="d-ville">Lieu ou trajet</label><input id="d-ville" value="${esc(d.ville)}" autocomplete="off"></div>
          <div class="field"><label for="d-sect">Service</label><select id="d-sect"><option value="">À préciser</option>${SECTEURS.map(s => `<option${s === d.secteur ? ' selected' : ''}>${s}</option>`).join('')}</select></div></div>
        <div class="grid2"><div class="field" data-num><label for="d-val">Valeur estimée</label><input id="d-val" inputmode="numeric" value="${d.valeur ? d.valeur : ''}" placeholder="0"><span class="e">Un montant en chiffres.</span></div>
          <div class="field"><label for="d-etape">Étape</label><select id="d-etape">${STAGES.map(s => `<option value="${s.id}"${s.id === d.etape ? ' selected' : ''}>${s.name}</option>`).join('')}</select></div></div>
        <div class="grid2"><div class="field"><label for="d-next">Prochaine action</label><input id="d-next" value="${esc(d.next)}" placeholder="Ex. : Envoyer le prix" autocomplete="off"></div>
          <div class="field"><label for="d-due">Pour le</label><input id="d-due" type="date" value="${esc(d.due)}"></div></div>
        ${isNew ? '' : notesHtml(d).replace('<form class="addnote" data-note>', '<div class="addnote" data-note-wrap>').replace('</button></form></div>', '</button></div></div>').replace('type="submit">Ajouter', 'type="button" data-addnote>Ajouter')}
      </form>
      <div class="df">${isNew ? '' : (d.etape !== 'gagne' ? `<button class="btn btn-ok btn-sm" data-won>Marquer gagné</button>` : '') + (d.etape !== 'perdu' ? `<button class="btn btn-bad btn-sm" data-lost>Marquer perdu</button>` : '')}
        <span style="flex:1"></span><button class="btn btn-line" data-close type="button">Annuler</button><button class="btn btn-main" data-save type="button">${isNew ? 'Créer l’opportunité' : 'Enregistrer'}</button></div>`);
    const f = $('[data-deal]', drawer), btn = $('[data-save]', drawer);
    const read = () => ({ client: $('#d-client').value.trim(), titre: $('#d-titre').value.trim(), ville: $('#d-ville').value.trim(), secteur: $('#d-sect').value, valRaw: $('#d-val').value.replace(/[\s$]/g, '').replace(',', '.'), etape: $('#d-etape').value, next: $('#d-next').value.trim(), due: $('#d-due').value });
    const commit = (patch = {}) => {
      const v = read(); let ok = true;
      $('[data-req]', f).classList.toggle('err', !v.client); if (!v.client) { ok = false; $('#d-client').focus(); }
      const num = v.valRaw === '' ? 0 : Number(v.valRaw); const bad = !isFinite(num) || num < 0;
      $('[data-num]', f).classList.toggle('err', bad); if (bad && ok) { ok = false; $('#d-val').focus(); }
      if (!ok) return false;
      if (btn.disabled) return false; btn.disabled = true;
      const target = isNew ? { id: uid('d'), notes: [], created: now() } : d;
      const prev = target.etape;
      Object.assign(target, { client: v.client, titre: v.titre, ville: v.ville, secteur: v.secteur, valeur: Math.round(num), etape: v.etape, next: v.next, due: v.due }, patch);
      if ((target.etape === 'gagne' || target.etape === 'perdu') && prev !== target.etape) target.closed = now();
      if (isNew) { if (opts.from) { target.lead = opts.from.id; opts.from.statut = 'convertie'; opts.from.deal = target.id; } S.deals.push(target); }
      save(); return target;
    };
    $$('input', f).forEach(i => i.addEventListener('input', () => i.closest('.field') && i.closest('.field').classList.remove('err')));
    f.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && !e.target.closest('[data-note-wrap]')) { e.preventDefault(); btn.click(); } });
    btn.addEventListener('click', () => { const r = commit(); if (!r) return; closeDrawer(); opts.done && opts.done(r); toast(isNew ? 'Opportunité créée' : 'Modifications enregistrées'); });
    const won = $('[data-won]', drawer), lost = $('[data-lost]', drawer);
    won && won.addEventListener('click', () => { const r = commit({ etape: 'gagne', next: '', due: '' }); if (!r) return; closeDrawer(); opts.done && opts.done(r); toast('Bravo! Contrat gagné'); });
    lost && lost.addEventListener('click', () => { const r = commit({ etape: 'perdu', next: '', due: '' }); if (!r) return; closeDrawer(); opts.done && opts.done(r); toast('Opportunité marquée perdue'); });
    const an = $('[data-addnote]', drawer);
    an && an.addEventListener('click', () => { const i = $('#nt'), v = i.value.trim(); if (!v) return i.focus(); d.notes.push({ d: now(), txt: v }); save(); i.value = ''; const box = $('.notes', drawer); box.insertAdjacentHTML('afterbegin', `<div class="note"><small>à l’instant</small>${esc(v)}</div>`); const empty = $('.notes p', drawer); empty && empty.remove(); toast('Note ajoutée'); });
    $('#nt') && $('#nt').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); an.click(); } });
  };

  const page = document.body.dataset.page;
  badges();

  /* =================== Page : demandes du site =================== */
  if (page === 'demandes') {
    const F = { q: '', st: 'tous', sect: '' };
    const kpis = $('[data-kpis]'), listEl = $('[data-list]'), segEl = $('[data-seg]');
    const renderKpis = () => {
      const m30 = now() - 30 * D, in30 = S.leads.filter(l => l.date >= m30);
      const n = S.leads.filter(l => l.statut === 'nouvelle').length, r = S.leads.filter(l => l.statut === 'rappeler').length;
      const conv = in30.filter(l => l.statut === 'convertie').length;
      kpis.innerHTML = `<div class="kpi"><span>Nouvelles demandes</span><b>${n}</b><small>À traiter en premier</small></div>
        <div class="kpi"><span>À rappeler</span><b>${r}</b><small>Clients en attente d’un appel</small></div>
        <div class="kpi"><span>Reçues (30 jours)</span><b>${in30.length}</b><small>Formulaire du site Web</small></div>
        <div class="kpi"><span>Converties en opportunités</span><b>${in30.length ? Math.round(conv / in30.length * 100) : 0} %</b><small>${conv} sur ${in30.length} ce mois-ci</small></div>`;
    };
    const renderSeg = () => {
      const c = k => k === 'tous' ? S.leads.length : S.leads.filter(l => l.statut === k).length;
      segEl.innerHTML = [['tous', 'Toutes'], ['nouvelle', 'Nouvelles'], ['rappeler', 'À rappeler'], ['convertie', 'Converties'], ['archivee', 'Archivées']]
        .map(([k, t]) => `<button type="button" data-st="${k}" aria-pressed="${F.st === k}">${t} <em>${c(k)}</em></button>`).join('');
    };
    const renderList = () => {
      const q = F.q.toLowerCase();
      const rows = S.leads.filter(l => (F.st === 'tous' || l.statut === F.st) && (!F.sect || l.secteur === F.sect) &&
        (!q || [l.nom, l.ville, l.tel, l.courriel, ...(l.services || [])].join(' ').toLowerCase().includes(q))).sort((a, b) => b.date - a.date);
      if (!rows.length) {
        const filtered = F.q || F.sect || F.st !== 'tous';
        listEl.innerHTML = `<div class="empty"><h3>${filtered ? 'Aucun résultat' : 'Aucune demande'}</h3><p>${filtered ? 'Aucune demande ne correspond à ces filtres.' : 'Les demandes envoyées par le formulaire du site apparaîtront ici.'}</p>${filtered ? '<button class="btn btn-line" data-clear>Effacer les filtres</button>' : '<a class="btn btn-main" href="../index.html#estimation">Tester le formulaire du site ' + AR + '</a>'}</div>`;
        return;
      }
      listEl.innerHTML = `<div class="list-head" aria-hidden="true"><span>CLIENT</span><span>TRAJET · SERVICE</span><span>DÉTAILS</span><span>REÇUE</span><span>STATUT</span></div>` +
        rows.map(l => `<button type="button" class="row${l.statut === 'nouvelle' ? ' is-new' : ''}" data-id="${l.id}">
          <span class="who"><b>${esc(l.nom)}</b><small>${esc(l.tel)}</small></span>
          <span class="muted place">${esc(l.ville || 'Lieu à préciser')} · ${esc(l.secteur || '—')}</span>
          <span class="svc">${(l.services || []).slice(0, 3).map(s => `<span class="tag">${esc(s)}</span>`).join('')}${(l.services || []).length > 3 ? `<span class="tag">+${l.services.length - 3}</span>` : ''}</span>
          <span class="muted when">${esc(ago(l.date))}${l.fresh ? ' · <b style="color:#fff">via le site</b>' : ''}</span>
          <span class="st st-${l.statut}">${ST[l.statut]}</span></button>`).join('');
    };
    const all = () => { renderKpis(); renderSeg(); renderList(); badges(); };

    const openLead = l => {
      const acts = {
        nouvelle: `<button class="btn btn-line" data-act="rappeler">À rappeler</button><button class="btn btn-line" data-act="archivee">Archiver</button><span style="flex:1"></span><button class="btn btn-main" data-act="convert">Créer l’opportunité ${AR}</button>`,
        rappeler: `<button class="btn btn-line" data-act="archivee">Archiver</button><span style="flex:1"></span><button class="btn btn-main" data-act="convert">Créer l’opportunité ${AR}</button>`,
        convertie: `<span style="flex:1"></span><a class="btn btn-main" href="pipeline.html#${esc(l.deal)}">Voir dans le pipeline ${AR}</a>`,
        archivee: `<span style="flex:1"></span><button class="btn btn-line" data-act="nouvelle">Réactiver la demande</button>`
      };
      openDrawer(`<div class="dh"><div><h2 tabindex="-1">${esc(l.nom)}</h2><p>Reçue ${esc(ago(l.date))} · ${esc(l.source)} · <span class="st st-${l.statut}" style="height:22px;vertical-align:1px">${ST[l.statut]}</span></p></div><button class="icon-btn" data-close aria-label="Fermer">${X}</button></div>
        <div class="db">
          <div class="blk"><h4>COORDONNÉES</h4><dl class="kv"><dt>Téléphone</dt><dd>${l.tel ? `<a href="tel:${esc(l.tel.replace(/\D/g, ''))}">${esc(l.tel)}</a>` : '—'}</dd><dt>Courriel</dt><dd>${l.courriel ? `<a href="mailto:${esc(l.courriel)}">${esc(l.courriel)}</a>` : '—'}</dd><dt>Lieu ou trajet</dt><dd>${esc(l.ville || '—')}</dd></dl></div>
          <div class="blk"><h4>DEMANDE</h4><dl class="kv"><dt>Service</dt><dd>${esc(l.secteur || '—')}</dd><dt>Détails</dt><dd>${esc((l.services || []).join(', ') || '—')}</dd><dt>Quand</dt><dd>${esc(l.debut || '—')}</dd><dt>Entreprise</dt><dd>${esc(l.taille || '—')}</dd></dl></div>
          ${l.message ? `<div class="blk"><h4>MESSAGE DU CLIENT</h4><p class="msg">${esc(l.message)}</p></div>` : ''}
          ${notesHtml(l)}
        </div>
        <div class="df">${acts[l.statut]}</div>`);
      bindNote(l, () => openLead(l));
      $$('[data-act]', drawer).forEach(b => b.addEventListener('click', () => {
        const a = b.dataset.act;
        if (a === 'convert') {
          return dealForm({ client: l.nom, titre: [l.secteur, ...(l.services || [])].filter(Boolean).join(' : ').replace(' : ', ' · '), ville: l.ville, secteur: l.secteur, valeur: 0, etape: 'visite', next: 'Préparer le prix', due: isoIn(1) }, { from: l, done: () => all() });
        }
        l.statut = a; delete l.fresh; save(); all(); openLead(l);
        toast(a === 'rappeler' ? 'Demande à rappeler' : a === 'archivee' ? 'Demande archivée' : 'Demande réactivée');
      }));
    };

    $('[data-q]').addEventListener('input', e => { F.q = e.target.value; renderList(); });
    $('[data-sect]').addEventListener('change', e => { F.sect = e.target.value; renderList(); });
    segEl.addEventListener('click', e => { const b = e.target.closest('[data-st]'); if (!b) return; F.st = b.dataset.st; renderSeg(); renderList(); });
    listEl.addEventListener('click', e => {
      if (e.target.closest('[data-clear]')) { F.q = ''; F.sect = ''; F.st = 'tous'; $('[data-q]').value = ''; $('[data-sect]').value = ''; renderSeg(); renderList(); return; }
      const r = e.target.closest('[data-id]'); if (r) openLead(S.leads.find(l => l.id === r.dataset.id));
    });
    all();
    if (added) toast(added === 1 ? '1 nouvelle demande reçue du site' : `${added} nouvelles demandes reçues du site`);
  }

  /* =================== Page : pipeline de vente =================== */
  if (page === 'pipeline') {
    const board = $('[data-board]'), kpis = $('[data-kpis]');
    let q = '';
    const today = new Date().toISOString().slice(0, 10);
    const renderKpis = () => {
      const open = S.deals.filter(d => !['gagne', 'perdu'].includes(d.etape)), m30 = now() - 30 * D;
      const won = S.deals.filter(d => d.etape === 'gagne' && (d.closed || 0) >= m30), closed = S.deals.filter(d => ['gagne', 'perdu'].includes(d.etape) && (d.closed || 0) >= m30);
      const late = open.filter(d => d.due && d.due < today).length;
      kpis.innerHTML = `<div class="kpi"><span>Pipeline actif</span><b>${money(open.reduce((s, d) => s + d.valeur, 0))}</b><small>${open.length} opportunités en cours</small></div>
        <div class="kpi"><span>Gagné (30 jours)</span><b>${money(won.reduce((s, d) => s + d.valeur, 0))}</b><small>${won.length} contrat${won.length > 1 ? 's' : ''} signé${won.length > 1 ? 's' : ''}</small></div>
        <div class="kpi"><span>Taux de conclusion</span><b>${closed.length ? Math.round(won.length / closed.length * 100) : 0} %</b><small>Gagnés sur conclus, 30 jours</small></div>
        <div class="kpi"><span>Suivis en retard</span><b style="${late ? 'color:var(--warn)' : ''}">${late}</b><small>Prochaine action dépassée</small></div>`;
    };
    const card = d => {
      const i = STAGES.findIndex(s => s.id === d.etape), late = d.due && d.due < today && i < 4;
      return `<article class="card" draggable="true" data-id="${d.id}" tabindex="0" aria-label="${esc(d.client)}, ${money(d.valeur)}">
        <div class="t"><b>${esc(d.client)}</b><span class="v">${money(d.valeur)}</span></div>
        <p>${esc(d.titre || 'Projet à préciser')}</p><p>${esc(d.ville || '')}${d.secteur ? ' · ' + esc(d.secteur) : ''}</p>
        ${d.next ? `<div class="nx${late ? ' late' : ''}">${late ? 'En retard · ' : ''}${esc(d.next)}${d.due ? ' · ' + esc(day(d.due)) : ''}</div>` : d.raison ? `<div class="nx" style="color:var(--steel)">${esc(d.raison)}</div>` : ''}
        <div class="mv"><button class="icon-btn" data-move="-1" aria-label="Reculer d’une étape"${i === 0 ? ' disabled' : ''}>${L}</button><span style="font-size:12px;color:var(--steel)">Déplacer</span><button class="icon-btn" data-move="1" aria-label="Avancer d’une étape"${i === STAGES.length - 1 ? ' disabled' : ''}>${AR}</button></div></article>`;
    };
    const renderBoard = () => {
      const ql = q.toLowerCase();
      board.innerHTML = STAGES.map(s => {
        const ds = S.deals.filter(d => d.etape === s.id && (!ql || [d.client, d.titre, d.ville].join(' ').toLowerCase().includes(ql)));
        return `<section class="col${s.id === 'gagne' ? ' won' : s.id === 'perdu' ? ' lost' : ''}" data-stage="${s.id}" aria-label="${s.name}">
          <header class="ch"><div><h3>${s.name}</h3><span class="c">${ds.length}</span></div><small>${money(ds.reduce((a, d) => a + d.valeur, 0))}</small></header>
          <div class="cards">${ds.length ? ds.map(card).join('') : `<p class="none">${ql ? 'Aucun résultat' : 'Glissez une carte ici'}</p>`}</div>
          ${s.id === 'qualifier' ? '<button class="add" type="button" data-new>+ Ajouter une opportunité</button>' : ''}</section>`;
      }).join('');
    };
    const all = () => { renderKpis(); renderBoard(); badges(); };
    const move = (d, to) => {
      if (!d || d.etape === to) return;
      d.etape = to; if (to === 'gagne' || to === 'perdu') { d.closed = now(); d.next = ''; d.due = ''; }
      save(); all(); toast(`${d.client} → ${STAGES.find(s => s.id === to).name}`);
      const c = $(`[data-id="${d.id}"]`, board); c && c.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    };

    board.addEventListener('click', e => {
      if (e.target.closest('[data-new]')) return dealForm({ client: '', titre: '', ville: '', secteur: '', valeur: 0, etape: 'qualifier', next: '', due: '' }, { done: all });
      const mv = e.target.closest('[data-move]'), c = e.target.closest('.card'); if (!c) return;
      const d = S.deals.find(x => x.id === c.dataset.id);
      if (mv) { e.stopPropagation(); const i = STAGES.findIndex(s => s.id === d.etape) + Number(mv.dataset.move); if (STAGES[i]) move(d, STAGES[i].id); return; }
      dealForm(d, { done: all });
    });
    board.addEventListener('keydown', e => { const c = e.target.closest && e.target.matches('.card') && e.target; if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); dealForm(S.deals.find(x => x.id === c.dataset.id), { done: all }); } });
    // Glisser-déposer (ordinateur). Au tactile, les flèches de chaque carte servent à déplacer.
    let dragId = null;
    board.addEventListener('dragstart', e => { const c = e.target.closest('.card'); if (!c) return; dragId = c.dataset.id; c.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragId); });
    board.addEventListener('dragend', e => { const c = e.target.closest('.card'); c && c.classList.remove('drag'); $$('.col.over', board).forEach(x => x.classList.remove('over')); });
    board.addEventListener('dragover', e => { const col = e.target.closest('.col'); if (!col || !dragId) return; e.preventDefault(); $$('.col.over', board).forEach(x => x !== col && x.classList.remove('over')); col.classList.add('over'); });
    board.addEventListener('drop', e => { const col = e.target.closest('.col'); if (!col || !dragId) return; e.preventDefault(); move(S.deals.find(d => d.id === dragId), col.dataset.stage); dragId = null; });

    $('[data-q]').addEventListener('input', e => { q = e.target.value; renderBoard(); });
    $('[data-newdeal]').addEventListener('click', () => dealForm({ client: '', titre: '', ville: '', secteur: '', valeur: 0, etape: 'qualifier', next: '', due: '' }, { done: all }));
    all();
    const h = location.hash.slice(1), hd = h && S.deals.find(d => d.id === h);
    if (hd) { const c = $(`[data-id="${hd.id}"]`, board); c && c.scrollIntoView({ block: 'nearest', inline: 'center' }); dealForm(hd, { done: all }); }
  }
})();
