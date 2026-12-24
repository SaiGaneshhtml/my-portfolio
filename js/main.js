(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var root = document.documentElement;

  /* Storage can be blocked or full, so every read and write is guarded. */
  function load(store, key) { try { return store.getItem(key); } catch (e) { return null; } }
  function save(store, key, value) { try { store.setItem(key, value); return true; } catch (e) { return false; } }

  /* ---- Header: cobalt over the hero, paper after it ---- */
  var nav = $('siteNav');
  new IntersectionObserver(function (entries) {
    nav.classList.toggle('on-hero', entries[0].isIntersecting);
  }, { rootMargin: '-72px 0px 0px 0px' }).observe($('hero'));

  /* ---- Mobile menu ---- */
  var menuBtn = $('menuBtn'), navLinks = $('navLinks');
  function setMenu(open) {
    navLinks.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  }
  menuBtn.addEventListener('click', function () { setMenu(!navLinks.classList.contains('open')); });
  navLinks.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('click', function (e) { if (!nav.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && navLinks.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
  });

  /* ---- Theme ---- */
  var themeBtn = $('themeBtn');
  function setTheme(theme) {
    root.dataset.theme = theme;
    themeBtn.setAttribute('aria-label', theme === 'dark' ? 'Use light theme' : 'Use dark theme');
  }
  setTheme(root.dataset.theme === 'dark' ? 'dark' : 'light');
  themeBtn.addEventListener('click', function () {
    var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    save(localStorage, 'sg_theme', next);
  });

  /* ---- Hero artwork: picking a layer opens the stack above it ---- */
  var stack = $('stack'), layerEls = stack.querySelectorAll('.layer'), layerBtns = document.querySelectorAll('.layers button');
  var tools = $('layerTools'), hint = tools.textContent, picked = '';
  function openLayer(name) {
    var at = -1;
    layerEls.forEach(function (g, i) { if (g.dataset.layer === name) at = i; });
    layerEls.forEach(function (g, i) {
      /* Layers above rise, layers below sink a little, so the chosen one stands clear. */
      g.style.transform = at < 0 || i === at ? '' : 'translateY(' + (i > at ? -22 : 8) + 'px)';
    });
    tools.textContent = hint;
    layerBtns.forEach(function (b) {
      var on = b.dataset.layer === name;
      b.setAttribute('aria-pressed', String(on));
      if (on) tools.textContent = b.dataset.tools;
    });
  }
  layerBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      picked = picked === b.dataset.layer ? '' : b.dataset.layer;
      openLayer(picked);
    });
  });
  /* Pick by where each layer rests, not where it has moved to, so nothing flickers. */
  var bands = stack.dataset.bands.split(' ').map(Number);
  function layerAt(e) {
    var r = stack.getBoundingClientRect(), k = Math.min(r.width / 400, r.height / 320);
    var x = (e.clientX - r.left - r.width / 2) / k, y = (e.clientY - r.top - r.height / 2) / k + 160;
    if (Math.abs(x) > 116) return '';
    y += Math.abs(x) / 2;
    for (var i = bands.length - 1; i >= 0; i--) if (y < bands[i] + 14) return layerEls[i].dataset.layer;
    return '';
  }
  stack.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') openLayer(layerAt(e) || picked); });
  stack.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') openLayer(picked); });
  stack.addEventListener('click', function (e) { picked = layerAt(e); openLayer(picked); });

  /* ---- Project slider: native scrolling, with the cards either side turned in 3D ---- */
  var slider = $('slider'), cardList = $('projectCards'), prevBtn = $('prevBtn'), nextBtn = $('nextBtn'), dots = $('dots');
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  var queued = false, now = -1;
  function cards() { return Array.prototype.slice.call(cardList.children); }
  function offset(card) { return card.offsetLeft + card.offsetWidth / 2 - slider.clientWidth / 2; }
  function drawSlider() {
    queued = false;
    var all = cards(), small = slider.clientWidth < 760, best = 0, near = Infinity;
    all.forEach(function (c, i) {
      /* How many cards away from the middle. offsetLeft ignores transforms, so this cannot feed back. */
      var d = (offset(c) - slider.scrollLeft) / c.offsetWidth, far = Math.abs(d), t = Math.min(far, 1);
      if (far < near) { near = far; best = i; }
      c.style.zIndex = 20 - Math.round(far * 2);
      c.firstElementChild.style.transform = still.matches ? '' :
        'perspective(1400px) translateX(' + (small ? 0 : -d * 11) + '%) translateZ(' + -t * (small ? 40 : 120) + 'px) rotateY(' +
        Math.max(-1, Math.min(1, d)) * (small ? -14 : -28) + 'deg)';
    });
    if (best === now && dots.children.length === all.length) return;
    now = best;
    all.forEach(function (c, i) { c.classList.toggle('on', i === best); });
    dots.replaceChildren.apply(dots, all.map(function (c, i) {
      var s = document.createElement('span');
      s.className = (c.className.match(/c-\w+/) || ['c-fe'])[0] + (i === best ? ' on' : '');
      return s;
    }));
    prevBtn.disabled = best === 0;
    nextBtn.disabled = best === all.length - 1;
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(drawSlider); } }
  function goTo(i, instant) {
    var c = cards()[i];
    if (c) slider.scrollTo({ left: offset(c), behavior: instant || still.matches ? 'auto' : 'smooth' });
  }
  function startCard() { goTo(cards().findIndex(function (c) { return c.hasAttribute('data-start'); }), true); }
  prevBtn.addEventListener('click', function () { goTo(now - 1); });
  nextBtn.addEventListener('click', function () { goTo(now + 1); });
  slider.addEventListener('keydown', function (e) {
    if (e.target !== slider || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    goTo(now + (e.key === 'ArrowRight' ? 1 : -1));
  });
  /* A click on a turned card brings it to the middle first. */
  cardList.addEventListener('click', function (e) {
    var i = cards().indexOf(e.target.closest('.slide'));
    if (i >= 0 && i !== now) { e.preventDefault(); goTo(i); }
  });
  /* A link reached by keyboard must be in view. */
  cardList.addEventListener('focusin', function (e) {
    if (e.target.matches(':focus-visible')) goTo(cards().indexOf(e.target.closest('.slide')));
  });
  slider.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', function () { goTo(now, true); queue(); });
  startCard();
  drawSlider();

  /* ---- Finished repos from projects.json (kept current by the GitHub Action) ---- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function action(url, icon, label, project) {
    if (!/^https?:\/\//i.test(url || '')) return null;
    var a = el('a', 'act' + (icon === 'demo' ? ' solid' : ''));
    a.href = url; a.target = '_blank'; a.rel = 'noopener';
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    var use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    svg.setAttribute('class', 'ico'); svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', '#i-' + icon);
    svg.appendChild(use); a.appendChild(svg);
    a.appendChild(el('span', '', label));
    a.appendChild(el('span', 'sr', ' for ' + project));
    return a;
  }
  var NAMES = {
    '3d': '3D', '5g': '5G', css3: 'CSS3', html5: 'HTML5', javascript: 'JavaScript', typescript: 'TypeScript',
    threejs: 'Three.js', nodejs: 'Node.js', nextjs: 'Next.js', mongodb: 'MongoDB', influxdb: 'InfluxDB',
    'ui-ux': 'UI/UX', 'open-ran': 'Open RAN', rxjs: 'RxJS', jwt: 'JWT', angular: 'Angular', react: 'React',
    express: 'Express', docker: 'Docker', python: 'Python', fastapi: 'FastAPI', tailwindcss: 'Tailwind CSS'
  };
  function projectCard(p) {
    var title = p.display_name || p.name;
    var slide = el('li', 'slide c-fe'), card = el('article', 'card'), thumb = el('div', 'thumb'), body = el('div', 'card-body');
    slide.dataset.repo = p.name;
    var tile = el('div', 'name-tile', title);
    tile.setAttribute('aria-hidden', 'true');
    if (/^https:\/\//.test(p.thumbnail || '')) {
      var img = el('img');
      img.alt = 'Screenshot of ' + title;
      img.onerror = function () { thumb.replaceChildren(tile); };
      img.src = p.thumbnail;
      var shot = el('div', 'shot');
      shot.appendChild(img);
      thumb.appendChild(shot);
    } else thumb.appendChild(tile);
    body.appendChild(el('h3', '', title));
    if (p.description) body.appendChild(el('p', 'kind', p.description.replace(/\s+[—–]\s+/g, ': ')));
    var story = el('dl', 'case');
    [['The issue', p.problem], ['Why it matters', p.why], ['What I fixed', p.solution]].forEach(function (s) {
      if (!s[1]) return;
      var d = el('div');
      d.appendChild(el('dt', '', s[0])); d.appendChild(el('dd', '', s[1]));
      story.appendChild(d);
    });
    if (story.children.length) body.appendChild(story);
    var tags = el('ul', 'tags');
    (p.topics && p.topics.length ? p.topics : [p.language]).filter(Boolean).slice(0, 6)
      .forEach(function (t) { tags.appendChild(el('li', '', NAMES[t.toLowerCase()] || t.replace(/-/g, ' '))); });
    body.appendChild(tags);
    var acts = el('div', 'acts');
    [action(p.github_url, 'github', 'GitHub', title), action(p.homepage, 'demo', 'Live demo', title)]
      .forEach(function (a) { if (a) acts.appendChild(a); });
    body.appendChild(acts);
    card.appendChild(thumb); card.appendChild(body);
    slide.appendChild(card);
    return slide;
  }
  fetch('projects.json')
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (data) {
      var first = cardList.firstElementChild, added = false;
      ((data && data.projects) || []).forEach(function (p) {
        /* A repo that already has its own card is not shown twice. */
        if (document.querySelector('[data-repo="' + CSS.escape(p.name) + '"]')) return;
        cardList.insertBefore(projectCard(p), first);
        added = true;
      });
      if (added) { now = -1; startCard(); queue(); }
    })
    .catch(function () { /* The projects written in the page still show. */ });

  /* ---- Contact form (FormSubmit.co) ---- */
  var form = $('contactForm'), statusEl = $('formStatus'), submitBtn = $('submitBtn');
  function say(text, cls) { statusEl.textContent = text; statusEl.className = 'form-status ' + (cls || ''); }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    submitBtn.disabled = true;
    say('Sending…');
    fetch('https://formsubmit.co/ajax/64f2eda054e0a6078324d1e3f8b5a734', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form)))
    }).then(function (res) { return res.json(); }).then(function (data) {
      /* FormSubmit answers with the string "true" or "false". */
      if (String(data.success) === 'true') { say('Message sent. I’ll get back to you soon.', 'ok'); form.reset(); }
      else say('That didn’t send. Try again, or email me directly.', 'err');
    }).catch(function () {
      say('No connection to the mail service. Try again, or email me directly.', 'err');
    }).finally(function () { submitBtn.disabled = false; });
  });

  /* ---- Resume manager (#admin): a convenience gate, not security ---- */
  var ADMIN_PASSWORD = 'sai@2025';
  var DATA = 'sg_resume_base64', NAME = 'sg_resume_filename', SESSION = 'sg_admin_session';
  var DEFAULT_RESUME = 'SaiGanesh_Dinavahi_FullStack_Developer.pdf';
  var loginMsg = $('adminLoginMsg'), uploadMsg = $('adminUploadMsg'), password = $('adminPassword');

  function refreshResume() {
    var data = load(localStorage, DATA), name = load(localStorage, NAME);
    $('resumeBtn').href = data || DEFAULT_RESUME;
    $('resumeBtn').setAttribute('download', data ? (name || 'resume.pdf') : DEFAULT_RESUME);
    $('currentFileName').textContent = name || 'No resume uploaded yet';
    $('currentFileStatus').textContent = name ? '(active)' : '';
  }
  function showPanel(unlocked) {
    $('adminLoginBox').hidden = unlocked;
    $('adminPanelBox').hidden = !unlocked;
  }
  function route() {
    var admin = location.hash === '#admin';
    document.body.classList.toggle('admin-mode', admin);
    if (admin) showPanel(load(sessionStorage, SESSION) === '1');
  }
  function note(node, text, cls) { node.textContent = text; node.className = 'admin-msg ' + cls; }

  refreshResume();
  route();
  window.addEventListener('hashchange', route);

  function unlock() {
    if (password.value !== ADMIN_PASSWORD) { note(loginMsg, 'Incorrect password. Try again.', 'err'); return; }
    save(sessionStorage, SESSION, '1');
    note(loginMsg, '', '');
    showPanel(true);
  }
  $('adminLoginBtn').addEventListener('click', unlock);
  password.addEventListener('keydown', function (e) { if (e.key === 'Enter') unlock(); });
  $('adminLogout').addEventListener('click', function (e) {
    e.preventDefault();
    try { sessionStorage.removeItem(SESSION); } catch (err) { /* nothing stored */ }
    password.value = '';
    showPanel(false);
  });
  $('resumeSaveBtn').addEventListener('click', function () {
    var file = $('resumeUpload').files[0];
    if (!file) { note(uploadMsg, 'Choose a PDF file first.', 'err'); return; }
    if (file.type !== 'application/pdf') { note(uploadMsg, 'Only PDF files are supported.', 'err'); return; }
    var reader = new FileReader();
    reader.onload = function () {
      if (save(localStorage, DATA, reader.result) && save(localStorage, NAME, file.name)) {
        note(uploadMsg, 'Resume updated in this browser.', 'ok');
        refreshResume();
      } else {
        note(uploadMsg, 'Could not save the file. It may be too large for browser storage.', 'err');
      }
    };
    reader.readAsDataURL(file);
  });
})();
