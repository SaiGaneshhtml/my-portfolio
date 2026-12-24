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
  }, { rootMargin: '-64px 0px 0px 0px' }).observe($('hero'));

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

  /* ---- Hero artwork: the layers take turns opening by themselves, and visitors can take over ---- */
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  var stack = $('stack'), tools = $('layerTools'), playBtn = $('playBtn');
  var layerEls = Array.prototype.slice.call(stack.querySelectorAll('.layer'));
  var layerBtns = Array.prototype.slice.call(document.querySelectorAll('.layers [data-layer]'));
  var turn = -1, tour = true, paused = false, hovering = false, onScreen = true, timer = 0;
  function openLayer(name) {
    var at = layerEls.findIndex(function (g) { return g.dataset.layer === name; });
    stack.classList.toggle('open', at >= 0);
    layerEls.forEach(function (g, i) {
      g.classList.toggle('lit', i === at);
      /* Layers above rise and layers below sink, so the chosen one stands clear. */
      g.style.transform = at < 0 || i === at || still.matches ? '' : 'translateY(' + (i > at ? -24 : 8) + 'px)';
    });
    layerBtns.forEach(function (b, i) {
      var on = b.dataset.layer === name;
      b.setAttribute('aria-pressed', String(on));
      if (!on) return;
      turn = i;
      if (tour) return; /* the quick first lap is for the eyes; the words start after it */
      var plain = document.createElement('strong');
      plain.textContent = b.dataset.plain;
      tools.replaceChildren(plain, b.dataset.tools);
    });
  }
  function next() {
    if (tour && turn === layerBtns.length - 1) tour = false;
    openLayer(layerBtns[(turn + 1) % layerBtns.length].dataset.layer);
  }
  function schedule(wait) {
    clearTimeout(timer);
    if (paused || hovering || !onScreen || document.hidden) return;
    timer = setTimeout(function () { next(); schedule(); }, wait || (tour ? 580 : 1900));
  }
  function setPaused(value) {
    paused = value;
    tour = false;
    playBtn.classList.toggle('paused', paused);
    playBtn.setAttribute('aria-label', paused ? 'Play the animation' : 'Pause the animation');
    /* Read changes aloud only when the visitor made them. */
    tools.setAttribute('aria-live', paused ? 'polite' : 'off');
    schedule(400);
  }
  playBtn.addEventListener('click', function () { setPaused(!paused); });
  layerBtns.forEach(function (b) {
    b.addEventListener('click', function () { setPaused(true); openLayer(b.dataset.layer); });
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
  function hover(on) { if (hovering !== on) { hovering = on; schedule(); } }
  stack.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var name = layerAt(e);
    hover(!!name);
    if (name) { tour = false; openLayer(name); }
  });
  stack.addEventListener('pointerleave', function () { hover(false); });
  stack.addEventListener('click', function (e) { var name = layerAt(e); if (name) { setPaused(true); openLayer(name); } });
  document.addEventListener('visibilitychange', function () { schedule(); });
  new IntersectionObserver(function (entries) { onScreen = entries[0].isIntersecting; schedule(); }).observe(stack);
  schedule(700);

  /* ---- Projects and certifications: a ring that never ends. Drag it, swipe it, or use the arrows ---- */
  function makeRing(slider, cardList, dots, prevBtn, nextBtn) {
    var slides = [], pos = 0, goal = 0, front = -1, frame = 0, last = 0;
    function mod(a, n) { return ((a % n) + n) % n; }
    function readSlides() {
      slides = Array.prototype.slice.call(cardList.children);
      pos = goal = Math.max(0, slides.findIndex(function (s) { return s.hasAttribute('data-start'); }));
      front = -1;
      dots.replaceChildren.apply(dots, slides.map(function (s) {
        var d = document.createElement('span');
        d.className = (s.className.match(/c-\w+/) || ['c-fe'])[0];
        return d;
      }));
      drawRing();
    }
    function drawRing() {
      var n = slides.length, wide = slider.clientWidth, w = slides[0].offsetWidth, small = wide < 760;
      var rx = small ? w * 1.5 : Math.min(Math.max(wide * 0.49, w * 1.45), 900), rz = small ? 260 : 500;
      slides.forEach(function (s, i) {
        /* Steps from the front, the short way round. A short ring fades where its two ends meet. */
        var d = mod(i - pos + n / 2, n) - n / 2, far = Math.abs(d), angle = d * Math.PI * 2 / Math.max(n, 10);
        var tilt = Math.max(-1, Math.min(1, d)) * (small ? -20 : -34) * Math.max(0, Math.cos(angle / 2));
        s.style.transform = 'perspective(1300px) translate3d(' + (rx * Math.sin(angle)).toFixed(1) + 'px,0,' +
          (-rz * (1 - Math.cos(angle))).toFixed(1) + 'px) rotateY(' + tilt.toFixed(2) + 'deg)';
        s.style.zIndex = Math.round(100 + 100 * Math.cos(angle));
        s.style.opacity = Math.max(0, Math.min(1, 1 + (2.6 - far), (n / 2 - far) * 2)).toFixed(2);
        s.style.pointerEvents = far > 2.5 ? 'none' : '';
      });
      var f = mod(Math.round(pos), n);
      if (f === front) return;
      front = f;
      slides.forEach(function (s, i) { s.classList.toggle('on', i === f); });
      Array.prototype.forEach.call(dots.children, function (d, i) { d.classList.toggle('on', i === f); });
    }
    function spin(now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      pos += (goal - pos) * (1 - Math.exp(-dt * 8));
      if (Math.abs(goal - pos) < 0.001) { pos = goal; frame = 0; } else frame = requestAnimationFrame(spin);
      drawRing();
    }
    function turnTo(to) {
      goal = to;
      if (still.matches) { pos = goal; drawRing(); return; }
      if (!frame) { last = performance.now(); frame = requestAnimationFrame(spin); }
    }
    function hold() { cancelAnimationFrame(frame); frame = 0; }
    /* Bring card i to the front, the short way round. */
    function bring(i) { var n = slides.length; turnTo(Math.round(goal) + mod(i - Math.round(goal) + Math.floor(n / 2), n) - Math.floor(n / 2)); }
    prevBtn.addEventListener('click', function () { turnTo(Math.round(goal) - 1); });
    nextBtn.addEventListener('click', function () { turnTo(Math.round(goal) + 1); });
    slider.addEventListener('keydown', function (e) {
      if (e.target !== slider || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      e.preventDefault();
      turnTo(Math.round(goal) + (e.key === 'ArrowRight' ? 1 : -1));
    });

    var drag = null, dragged = false;
    function perCard() { return slides[0].offsetWidth * 0.85; }
    slider.addEventListener('pointerdown', function (e) {
      dragged = false;
      if (e.button === 0) drag = { id: e.pointerId, x: e.clientX, from: pos, at: e.timeStamp, lastX: e.clientX, speed: 0 };
    });
    slider.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x;
      if (!dragged) {
        if (Math.abs(dx) < 6) return;
        dragged = true;
        hold();
        slider.setPointerCapture(e.pointerId);
        slider.classList.add('dragging');
      }
      drag.speed = (e.clientX - drag.lastX) / Math.max(1, e.timeStamp - drag.at);
      drag.lastX = e.clientX; drag.at = e.timeStamp;
      pos = goal = drag.from - dx / perCard();
      drawRing();
    });
    function drop(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var speed = e.timeStamp - drag.at > 90 ? 0 : drag.speed;
      drag = null;
      slider.classList.remove('dragging');
      if (dragged) turnTo(Math.round(pos - Math.max(-2, Math.min(2, speed * 0.9))));
    }
    slider.addEventListener('pointerup', drop);
    slider.addEventListener('pointercancel', drop);
    slider.addEventListener('dragstart', function (e) { e.preventDefault(); });
    slider.addEventListener('click', function (e) {
      if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; return; }
      var i = slides.indexOf(e.target.closest('.slide'));
      if (i >= 0 && i !== front) { e.preventDefault(); bring(i); }
    }, true);
    /* Sideways trackpad scrolling turns the ring; up and down still scrolls the page. */
    var wheelRest = 0;
    slider.addEventListener('wheel', function (e) {
      var by = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
      if (Math.abs(by) <= Math.abs(e.shiftKey ? 0 : e.deltaY)) return;
      e.preventDefault();
      hold();
      pos = goal = pos + by * (e.deltaMode === 1 ? 24 : 1) / perCard();
      drawRing();
      clearTimeout(wheelRest);
      wheelRest = setTimeout(function () { turnTo(Math.round(pos)); }, 110);
    }, { passive: false });
    cardList.addEventListener('focusin', function (e) {
      if (e.target.matches(':focus-visible')) bring(slides.indexOf(e.target.closest('.slide')));
    });
    window.addEventListener('resize', drawRing);
    readSlides();

    /* The ring spins into place the first time it is seen, so people know it turns. */
    var entrance = false;
    if (!still.matches) {
      entrance = true;
      new IntersectionObserver(function (entries, watcher) {
        if (!entries[0].isIntersecting) return;
        watcher.disconnect();
        if (!entrance) return;
        entrance = false;
        if (!drag) { pos = goal - 4; turnTo(goal); }
      }, { threshold: 0.25 }).observe(slider);
    }
    return readSlides;
  }
  var cardList = $('projectCards');
  var readSlides = makeRing($('slider'), cardList, $('dots'), $('prevBtn'), $('nextBtn'));
  makeRing($('certSlider'), $('certCards'), $('certDots'), $('certPrev'), $('certNext'));

  /* ---- Skills: pick a level to light it up ---- */
  var skills = $('skills'), levelBtns = document.querySelectorAll('.level');
  levelBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      levelBtns.forEach(function (x) { x.setAttribute('aria-pressed', String(on && x === b)); });
      if (on) skills.dataset.level = b.dataset.level; else delete skills.dataset.level;
    });
  });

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
      if (added) readSlides();
    })
    .catch(function () { /* The projects written in the page still show. */ });

  /* ---- The contact helper: it waves hello, watches the pointer and follows the form ---- */
  var bot = $('bot'), bubble = $('bubble');
  function act(name) {
    bot.classList.remove(name);
    void bot.getBoundingClientRect(); /* lets the same animation run again */
    bot.classList.add(name);
  }
  bot.addEventListener('animationend', function (e) {
    ({ wave: ['wave'], blink: ['blink'], hop: ['hop'] }[e.animationName] || []).forEach(function (n) { bot.classList.remove(n); });
  });
  new IntersectionObserver(function (entries, watcher) {
    if (!entries[0].isIntersecting) return;
    watcher.disconnect();
    bot.classList.add('built');
    setTimeout(function () { act('wave'); }, 650);
    setTimeout(function () { act('blink'); }, 1500);
  }, { threshold: 0.4 }).observe(bot);

  var eyes = bot.querySelector('.eyes'), lights = bot.querySelectorAll('.light');
  $('contact').addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var r = bot.getBoundingClientRect();
    var dx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width * 0.6) / 260));
    var dy = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height * 0.4) / 200));
    /* The face is seen at an angle, so a look to the right also climbs. */
    eyes.setAttribute('transform', 'translate(' + (dx * 4).toFixed(1) + ' ' + (dy * 3 - dx * 2).toFixed(1) + ')');
  });

  var LINES = { fname: 'Nice to meet you', femail: 'Where should he reply?', fcompany: 'Where are you writing from?', fmessage: 'Tell him what you have in mind' };
  function filled(id) { return $(id).value.trim() !== '' && $(id).validity.valid; }
  function followForm() {
    var done = [filled('fname') || filled('fcompany'), filled('femail'), filled('fmessage')];
    lights.forEach(function (l) {
      l.classList.toggle('on', done[l.classList.contains('l0') ? 0 : l.classList.contains('l1') ? 1 : 2]);
    });
    bot.classList.toggle('ready', done[1] && done[2]);
    return done[1] && done[2];
  }
  $('contactForm').addEventListener('focusin', function (e) {
    if (!LINES[e.target.id]) return;
    bubble.textContent = LINES[e.target.id];
    act('blink');
  });
  $('contactForm').addEventListener('input', function (e) {
    var ready = followForm(), name = $('fname').value.trim().split(/\s+/)[0].slice(0, 16);
    if (ready) bubble.textContent = 'All set. Ready when you are';
    else if (e.target.id === 'fname') bubble.textContent = name ? 'Nice to meet you, ' + name : LINES.fname;
  });

  document.querySelectorAll('[data-copy]').forEach(function (b) {
    var rest = 0, label = b.getAttribute('aria-label');
    function show(text, spoken) { b.textContent = text; b.setAttribute('aria-label', spoken); }
    b.addEventListener('click', function () {
      function done(text) { show(text, text); clearTimeout(rest); rest = setTimeout(function () { show('Copy', label); }, 1800); }
      if (!navigator.clipboard) { done('Can’t copy'); return; }
      navigator.clipboard.writeText(b.dataset.copy).then(function () { done('Copied'); }, function () { done('Can’t copy'); });
    });
  });

  /* ---- Contact form (FormSubmit.co) ---- */
  var form = $('contactForm'), statusEl = $('formStatus'), submitBtn = $('submitBtn');
  function say(text, cls) { statusEl.textContent = text; statusEl.className = 'form-status ' + (cls || ''); }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    submitBtn.disabled = true;
    say('Sending…');
    bubble.textContent = 'On my way';
    fetch('https://formsubmit.co/ajax/64f2eda054e0a6078324d1e3f8b5a734', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form)))
    }).then(function (res) { return res.json(); }).then(function (data) {
      /* FormSubmit answers with the string "true" or "false". */
      if (String(data.success) === 'true') { say('Message sent. I’ll get back to you soon.', 'ok'); form.reset(); followForm(); bubble.textContent = 'Delivered. Thank you'; act('hop'); }
      else { bubble.textContent = 'That didn’t go through'; say('That didn’t send. Try again, or email me directly.', 'err'); }
    }).catch(function () {
      bubble.textContent = 'That didn’t go through';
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
