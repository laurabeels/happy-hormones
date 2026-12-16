/* =========================================================
   happy hormones · instellingen
   Vul hier je links in, tussen de aanhalingstekens.
   Meer hoef je in dit bestand niet te veranderen.
   ========================================================= */
var LINKS = {
  betaal: 'https://checkout.mailerlite.com/checkout/39743',        // betaallink van het complete e-book, bv. 'https://...'
  whatsapp: '0611066066',      // je mobiele nummer, bv. '0612345678'
  calendly: ''       // optioneel: je Calendly-link. Ingevuld? Dan gaat iemand na het aanmelden meteen door naar je agenda.
};

/* Formulieren koppelen. Leeg = het formulier toont alleen het bedankje.
   - scan en ebook: het 'action'-adres uit je MailerLite-formulier,
     bv. 'https://assets.mailerlite.com/jsonp/1234567/forms/123456789/subscribe'
   - plan: je Formspree-adres, bv. 'https://formspree.io/f/abcdwxyz' */
var FORMS = {
  scan: 'https://assets.mailerlite.com/jsonp/2870912/forms/206945808769091372/subscribe',          // MailerLite-formulier "Hormoonscan"
  ebook: 'https://assets.mailerlite.com/jsonp/2870912/forms/206946293480687105/subscribe',         // MailerLite-formulier "E-book gratis deel"
  plan: 'https://formspree.io/f/mjyrrdkp'           // Formspree: aanmelding kennismaking (komt in je mail)
};

/* ========================================================= */

(function () {
  // links invullen
  document.querySelectorAll('[data-link="betaal"]').forEach(function (a) {
    if (LINKS.betaal) a.href = LINKS.betaal; else a.addEventListener('click', function (e) { e.preventDefault(); alert('De betaallink is nog niet ingesteld.'); });
  });
  // whatsapp: 0612345678, +31 6 12345678 of 31612345678 worden allemaal 31612345678
  var wa = (LINKS.whatsapp || '').replace(/[^0-9]/g, '').replace(/^00/, '').replace(/^0/, '31');
  document.querySelectorAll('[data-link="whatsapp"]').forEach(function (a) {
    if (wa) a.href = 'https://wa.me/' + wa; else a.removeAttribute('target');
  });

  // menu: matglas tijdens scrollen
  var topbar = document.getElementById('topbar');
  function onScroll() { topbar.classList.toggle('scrolled', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // mobiel menu
  var burger = document.getElementById('burger');
  var menu = document.getElementById('mobileMenu');
  function setMenu(open) {
    if (open) menu.removeAttribute('hidden'); else menu.setAttribute('hidden', '');
    document.documentElement.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Menu sluiten' : 'Menu openen');
  }
  burger.addEventListener('click', function () { setMenu(menu.hasAttribute('hidden')); });
  menu.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () { setMenu(false); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  window.addEventListener('resize', function () { if (window.innerWidth > 900) setMenu(false); });

  // formulier versturen naar een dienst (als er een adres is ingevuld)
  function send(url, form, onderwerp) {
    if (!url) return Promise.resolve();
    var data = new FormData(form);
    // MailerLite verwacht de velden als fields[email], fields[name], ...
    if (/mailerlite\.com/.test(url)) {
      var ml = new FormData();
      data.forEach(function (v, k) { if (v !== '') ml.append('fields[' + k + ']', v); });
      ml.append('ml-submit', '1');
      ml.append('anticsrf', 'true');
      return fetch(url, { method: 'POST', body: ml, mode: 'no-cors' }).catch(function () {});
    }
    // Formspree (of een andere dienst): onderwerp van de mail die jij krijgt
    if (onderwerp) data.append('_subject', onderwerp);
    return fetch(url, { method: 'POST', body: data, headers: { 'Accept': 'application/json' } }).catch(function () {});
  }
  function validMail(m) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m); }

  // ===== hormoonscan =====
  var qs = [
    ['Hoe vaak heb je trek in zoet rond je menstruatie?', 'voeding'],
    ['Hoe vaak voel je je opgeblazen na het eten?', 'voeding'],
    ['Hoe vaak zie je pas daglicht als je de deur uit moet?', 'licht'],
    ["Hoe vaak zit je 's avonds lang op je telefoon?", 'licht'],
    ['Hoe vaak word je moe wakker?', 'slaap'],
    ["Hoe vaak lig je 's nachts te woelen?", 'slaap'],
    ['Hoe vaak voel je je gestrest of opgejaagd?', 'stress'],
    ['Hoe vaak lukt het je niet om echt te ontspannen?', 'stress'],
    ['Hoe vaak zit je het grootste deel van de dag?', 'beweging'],
    ['Hoe vaak kost sporten je meer energie dan het geeft?', 'beweging'],
    ['Hoe vaak brandt er een geurkaars of luchtverfrisser?', 'huis'],
    ['Hoe vaak kook je in een antiaanbakpan?', 'huis']
  ];
  var keys = ['voeding', 'licht', 'slaap', 'stress', 'beweging', 'huis'];
  var labels = { voeding: 'Voeding', licht: 'Licht', slaap: 'Slaap', stress: 'Stress', beweging: 'Beweging', huis: 'Gifvrij huis' };
  var step = 0, score = {};
  var elQ = document.getElementById('scanQ'), elGate = document.getElementById('scanGate'), elRes = document.getElementById('scanResult');

  function showQuestion() {
    document.getElementById('stepLabel').textContent = 'Vraag ' + (step + 1) + ' van ' + qs.length;
    document.getElementById('progressBar').style.width = Math.round(step / qs.length * 100) + '%';
    document.getElementById('question').textContent = qs[step][0];
  }
  document.querySelectorAll('.ans').forEach(function (b) {
    b.addEventListener('click', function () {
      var k = qs[step][1];
      score[k] = (score[k] || 0) + Number(b.dataset.v);
      step++;
      if (step < qs.length) { showQuestion(); }
      else { elQ.hidden = true; elGate.hidden = false; }
    });
  });

  // welke gebieden scoren het hoogst? (kunnen er meer zijn bij gelijke stand)
  function top() {
    var max = 0;
    keys.forEach(function (k) { max = Math.max(max, score[k] || 0); });
    if (max === 0) return [];
    return keys.filter(function (k) { return (score[k] || 0) === max; });
  }
  function joinLabels(list) {
    var l = list.map(function (k) { return labels[k]; });
    return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' & ' + l[l.length - 1];
  }
  function uitslagTekst() {
    var t = top();
    if (t.length === 0) return 'je basis staat al goed';
    if (t.length === keys.length) return 'alle gebieden even hoog';
    return joinLabels(t);
  }
  function showResult() {
    var t = top();
    var pre = document.getElementById('resultPre'), title = document.getElementById('resultTitle'), note = document.getElementById('resultNote');
    if (t.length === 0) {
      pre.textContent = 'mooi, je basis staat al goed';
      title.textContent = 'Lekker bezig!';
      note.textContent = 'Je scoort overal laag. In een gratis gesprek kijken we wat jou nog verder helpt.';
    } else if (t.length === keys.length) {
      pre.textContent = 'uit jouw antwoorden blijkt';
      title.textContent = 'Overal winst te halen';
      note.textContent = 'Alle gebieden scoren even hoog. In een gratis gesprek kijken we samen waar jij het beste kunt beginnen.';
    } else if (t.length > 1) {
      pre.textContent = 'jij kunt het beste beginnen bij';
      title.textContent = joinLabels(t);
      note.textContent = 'Deze gebieden scoren even hoog. Hoe langer de balk, hoe meer winst daar te halen is.';
    } else {
      pre.textContent = 'jij kunt het beste beginnen bij';
      title.textContent = labels[t[0]];
      note.textContent = 'Hoe langer de balk, hoe meer winst daar te halen is.';
    }
    var bars = document.getElementById('bars');
    bars.innerHTML = '';
    keys.forEach(function (k) {
      var pct = Math.max(4, Math.round((score[k] || 0) / 4 * 100));
      var row = document.createElement('div'); row.className = 'bar';
      var lab = document.createElement('span'); lab.textContent = labels[k];
      var track = document.createElement('div'); track.className = 'bar-track';
      var isTop = t.indexOf(k) > -1 && t.length < keys.length;
      var fill = document.createElement('div'); fill.className = 'bar-fill' + (isTop ? ' best' : ''); fill.style.width = '0%';
      track.appendChild(fill); row.appendChild(lab); row.appendChild(track); bars.appendChild(row);
      requestAnimationFrame(function () { requestAnimationFrame(function () { fill.style.width = pct + '%'; }); });
    });
    elGate.hidden = true; elRes.hidden = false;
  }
  elGate.addEventListener('submit', function (e) {
    e.preventDefault();
    var m = document.getElementById('scanMail').value.trim();
    var nm = document.getElementById('scanNaam').value.trim();
    if (!nm || !validMail(m)) { document.getElementById('scanError').hidden = false; return; }
    document.getElementById('scanError').hidden = true;
    // stuur ook de uitkomst mee, zodat je mailprogramma de juiste tips kan sturen
    var extra = elGate.querySelector('input[name="uitslag"]') || document.createElement('input');
    extra.type = 'hidden'; extra.name = 'uitslag'; extra.value = uitslagTekst();
    elGate.appendChild(extra);
    send(FORMS.scan, elGate);
    showResult();
  });
  document.getElementById('restartBtn').addEventListener('click', function () {
    step = 0; score = {}; elRes.hidden = true; elQ.hidden = false; showQuestion();
  });
  document.getElementById('shareBtn').addEventListener('click', function () {
    var url = location.origin + location.pathname + '#scan';
    var btn = this;
    if (navigator.share) { navigator.share({ title: 'happy hormones · hormoonscan', url: url }).catch(function () {}); return; }
    try { navigator.clipboard.writeText(url); } catch (e) {}
    btn.textContent = 'Link gekopieerd';
  });
  showQuestion();

  // ===== e-book =====
  var ebookForm = document.getElementById('ebookForm');
  ebookForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validMail(document.getElementById('ebookMail').value.trim())) { document.getElementById('ebookMail').focus(); return; }
    send(FORMS.ebook, ebookForm);
    ebookForm.hidden = true; document.getElementById('ebookThanks').hidden = false;
  });

  // ===== aanmelden =====
  var planForm = document.getElementById('planForm');
  planForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validMail(document.getElementById('planMail').value.trim())) { document.getElementById('planMail').focus(); return; }
    send(FORMS.plan, planForm, 'Nieuwe aanmelding kennismaking via happy-hormones.nl').then(function () {
      if (LINKS.calendly) { window.location.href = LINKS.calendly; return; }
      planForm.hidden = true; document.getElementById('planThanks').hidden = false;
    });
  });
})();
