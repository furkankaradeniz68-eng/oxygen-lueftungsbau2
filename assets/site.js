/* ============================================================================
   OXYGEN Lüftungsbau — site script (not part of the scroll-craft engine)
   ----------------------------------------------------------------------------
   Three independent jobs:
     1. The worldflight resize/spacer-zero guard (worldflight.md §7b).
     2. The signature move: the filling strand-drawing rail + the hero's
        kinetic line reveal, both driven by the same scroll read.
     3. The lead-capture chat widget (wireChatWidget) — a few questions,
        then the summary is sent through /api/send (Resend).
        Every [data-chat-trigger] button on the page (hero/CTA buttons,
        not just the floating one) opens the same chat.
   ========================================================================== */
(function () {
  'use strict';

  // ------------------------------------------------------- scroll-to-top --
  // Footer control, present on every page (worldflight + static subpages),
  // so it is wired here rather than inside the worldflight-only geometry
  // block below, which bails out early on pages with no [data-sc-mode].
  (function wireScrollTop() {
    var btns = document.querySelectorAll('[data-scroll-top]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, left: 0, behavior: reduce ? 'auto' : 'smooth' });
      });
    }
  })();

  // ------------------------------------------------------------ mobile nav --
  // Burger toggle for the header, present on every page (worldflight +
  // static subpages) so — like wireScrollTop above — it is wired here,
  // ahead of the worldflight-only early return below, rather than inside
  // the geometry block that bails out on pages with no [data-sc-mode].
  (function wireMobileNav() {
    var burger = document.getElementById('nav-burger');
    var panel = document.getElementById('mobile-nav');
    if (!burger || !panel) return;
    function closeMenu() {
      panel.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
      burger.setAttribute('aria-label', 'Menü öffnen');
    }
    function openMenu() {
      panel.classList.add('is-open');
      burger.setAttribute('aria-expanded', 'true');
      burger.setAttribute('aria-label', 'Menü schließen');
    }
    burger.addEventListener('click', function () {
      if (panel.classList.contains('is-open')) closeMenu(); else openMenu();
    });
    panel.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && panel.classList.contains('is-open')) closeMenu();
    });
  })();

  // ------------------------------------------------------------ form send --
  // Chat, Kontakt and Bewerbung all post to /api/send, which mails the
  // enquiry through Resend and sends the visitor a receipt. Until Resend is
  // configured (503 not_configured), while it refuses to send (502, e.g. the
  // domain is not verified yet), or when the network fails, the caller falls
  // back to a prepared e-mail in the visitor's own mail program, so no enquiry
  // is ever lost. Resolves to 'sent', 'fallback' or 'error'.
  var MAIL_TO = 'info@oxygen-lueftungsbau.de';
  function sendEnquiry(payload) {
    return fetch('/api/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      if (r.ok) {
        if (window.gtag) window.gtag('event', 'generate_lead', { form_type: payload.kind });
        return 'sent';
      }
      if (r.status === 502 || r.status === 503 || r.status === 404) return 'fallback';
      return 'error';
    }, function () { return 'fallback'; });
  }
  function mailtoHref(subject, body) {
    return 'mailto:' + MAIL_TO + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }
  var EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/;

  // --------------------------------------------------------- chat widget --
  // A handful of qualifying questions, then the summary goes out through
  // sendEnquiry() above — no third-party chat service. Present on every page
  // (worldflight + static subpages), so — like wireMobileNav above — it is
  // wired here, ahead of the worldflight-only early return.
  (function wireChatWidget() {
    var toggle = document.getElementById('chat-toggle');
    var panel = document.getElementById('chat-panel');
    var closeBtn = document.getElementById('chat-close');
    var messagesEl = document.getElementById('chat-messages');
    var form = document.getElementById('chat-input-area');
    var input = document.getElementById('chat-text-input');
    if (!toggle || !panel || !messagesEl || !form || !input) return;

    var QUESTIONS = [
      {
        id: 'art',
        label: 'Worum geht es bei Ihrer Anfrage?',
        type: 'choice',
        options: ['Lüftungstechnik', 'Anlagenbau', 'Rohrleitungsbau', 'CAD & Systemplanung', 'Bau- & Projektleitung', 'Personaldienstleistung', 'Akutes Problem', 'Sonstiges']
      },
      { id: 'ort', label: 'Wo befindet sich das Projekt bzw. die Baustelle?', placeholder: 'z. B. Stuttgart' },
      { id: 'termin', label: 'Wann soll es losgehen?', placeholder: 'z. B. ab sofort, in 4 Wochen …' },
      { id: 'name', label: 'Wie dürfen wir Sie nennen? Name und/oder Firma.', placeholder: 'Ihr Name oder Firma' },
      { id: 'kontakt', label: 'Wie erreichen wir Sie am besten — Telefon oder E-Mail?', placeholder: 'Telefonnummer oder E-Mail' }
    ];

    var started = false;
    var startedAt = 0;
    var step = 0;
    var answers = {};

    function scrollToEnd() {
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function addMessage(text, who) {
      var el = document.createElement('div');
      el.className = 'chat-msg chat-msg--' + who;
      el.textContent = text;
      messagesEl.appendChild(el);
      scrollToEnd();
      return el;
    }

    function addChoices(options, onPick) {
      var wrap = document.createElement('div');
      wrap.className = 'chat-choices';
      options.forEach(function (opt) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chat-choice';
        btn.textContent = opt;
        btn.addEventListener('click', function () {
          wrap.remove();
          onPick(opt);
        });
        wrap.appendChild(btn);
      });
      messagesEl.appendChild(wrap);
      scrollToEnd();
    }

    function summaryText() {
      return QUESTIONS.map(function (q) { return q.label + '\n' + (answers[q.id] || '-'); }).join('\n\n');
    }

    function showSummary() {
      form.hidden = true;
      addMessage('Danke! Hier ist Ihre Anfrage – bitte kurz prüfen und absenden.', 'bot');
      var box = document.createElement('div');
      box.className = 'chat-msg chat-msg--bot chat-summary';
      var dl = document.createElement('dl');
      QUESTIONS.forEach(function (q) {
        var dt = document.createElement('dt');
        dt.textContent = q.label;
        var dd = document.createElement('dd');
        dd.textContent = answers[q.id] || '-';
        dl.appendChild(dt);
        dl.appendChild(dd);
      });
      box.appendChild(dl);
      var send = document.createElement('button');
      send.type = 'button';
      send.className = 'btn btn--accent';
      send.textContent = 'Anfrage absenden';
      send.addEventListener('click', function () {
        send.disabled = true;
        send.textContent = 'Wird gesendet …';
        var contact = (answers.kontakt || '').trim();
        sendEnquiry({
          kind: 'chat',
          topic: answers.art,
          fields: QUESTIONS.map(function (q) { return [q.label, answers[q.id] || '-']; }),
          replyTo: EMAIL_RE.test(contact) ? contact : '',
          website: '',
          elapsed: Date.now() - startedAt
        }).then(function (result) {
          if (result === 'sent') {
            send.remove();
            addMessage('Vielen Dank, Ihre Anfrage ist bei uns angekommen. Wir melden uns zeitnah bei Ihnen.', 'bot');
          } else if (result === 'fallback') {
            var mail = document.createElement('a');
            mail.className = 'btn btn--accent';
            mail.href = mailtoHref('Neue Anfrage über die Website', summaryText());
            mail.textContent = 'Per E-Mail senden';
            send.replaceWith(mail);
            addMessage('Der direkte Versand ist gerade nicht möglich – tippen Sie auf „Per E-Mail senden“, Ihr E-Mail-Programm öffnet sich mit der fertigen Anfrage.', 'bot');
          } else {
            send.disabled = false;
            send.textContent = 'Erneut versuchen';
            addMessage('Das hat leider nicht geklappt. Bitte versuchen Sie es noch einmal oder rufen Sie uns an: 06323 9129790.', 'bot');
          }
          scrollToEnd();
        });
      });
      box.appendChild(send);
      messagesEl.appendChild(box);
      scrollToEnd();
    }

    function askStep() {
      var q = QUESTIONS[step];
      if (!q) { showSummary(); return; }
      addMessage(q.label, 'bot');
      if (q.type === 'choice') {
        form.hidden = true;
        addChoices(q.options, function (opt) { handleAnswer(opt); });
      } else {
        form.hidden = false;
        input.placeholder = q.placeholder || 'Ihre Antwort …';
        input.value = '';
        input.focus();
      }
    }

    function handleAnswer(value) {
      answers[QUESTIONS[step].id] = value;
      addMessage(value, 'user');
      step += 1;
      askStep();
    }

    // A trigger can carry data-chat-topic (e.g. "Werkvertrag"): that answers
    // the first question for the visitor, so the chat opens at question two.
    function answerTopic(topic) {
      if (!topic || step !== 0) return;
      var pending = messagesEl.querySelector('.chat-choices');
      if (pending) pending.remove();
      handleAnswer(topic);
    }

    function startConversation(topic) {
      if (started) { answerTopic(topic); return; }
      started = true;
      startedAt = Date.now();
      addMessage('Hallo! Ein paar kurze Fragen, dann ist Ihre Anfrage fertig und Sie können sie uns direkt senden.', 'bot');
      askStep();
      answerTopic(topic);
    }

    function openChat(topic) {
      panel.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      startConversation(typeof topic === 'string' ? topic : '');
      scrollToEnd();
    }
    function closeChat() {
      panel.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      toggle.focus();
    }

    toggle.addEventListener('click', function () { openChat(); });
    if (closeBtn) closeBtn.addEventListener('click', closeChat);
    // Every CTA on the page that used to be a wa.me link (hero, close-cta,
    // kontakt actions, ...) is now a [data-chat-trigger] button instead,
    // opening the same chat the floating button does.
    var triggers = document.querySelectorAll('[data-chat-trigger]');
    Array.prototype.forEach.call(triggers, function (el) {
      el.addEventListener('click', function () { openChat(el.getAttribute('data-chat-topic') || ''); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden) closeChat();
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var val = input.value.trim();
      if (!val) return;
      handleAnswer(val);
    });
  })();

  // ----------------------------------------------- clip variant by shape --
  // The engine serves the portrait -m clips to any touch device without a
  // mouse, whatever its shape. A Surface in tablet mode, an iPad or a phone
  // held sideways then stretches a 406x720 portrait clip across a landscape
  // screen: hugely zoomed and blurred. The portrait clips are only right on
  // portrait screens, so elsewhere the -m sources are removed before
  // ScrollCraft.mount() reads them and the engine falls back to the 1080p
  // clips. The engine never swaps a source once loaded, so turning the device
  // to the other shape reloads the page when the loaded variant no longer fits.
  (function pickClipVariantByShape() {
    if (!document.querySelector('[data-sc-mode="worldflight"]')) return;
    var portraitMQ = window.matchMedia('(orientation: portrait) and (max-width: 860px)');
    var portraitAtLoad = portraitMQ.matches;
    if (!portraitAtLoad) {
      Array.prototype.forEach.call(document.querySelectorAll('video[data-sc-src-mobile]'), function (v) {
        v.removeAttribute('data-sc-src-mobile');
      });
    }
    var onChange = function () { if (portraitMQ.matches !== portraitAtLoad) location.reload(); };
    if (portraitMQ.addEventListener) portraitMQ.addEventListener('change', onChange);
    else if (portraitMQ.addListener) portraitMQ.addListener(onChange);
  })();

  // ------------------------------------------------- team clip, desktop only --
  // The Team segment's video is a wide group shot; object-fit:cover would crop
  // roughly a third of its width off at phone viewports (the picture/contain
  // CSS note in index.html has the math), cutting people out of frame. Rather
  // than ship a second portrait clip, mobile drops the clip entirely and keeps
  // the always-visible, letterboxed group still — assets.md's licensed "drop
  // the clip on phones" path. This has to run BEFORE ScrollCraft.mount() below
  // sees the segment, since the engine wires up whatever <video> it finds.
  (function stripTeamClipOnMobile() {
    if (!window.matchMedia('(max-width: 860px)').matches) return;
    var seg = document.querySelector('[data-sc-waypoint="Team"]');
    var clip = seg && seg.querySelector('video');
    if (clip) clip.remove();
  })();

  // ------------------------------------------------------------ counters --
  // [data-count-to] numbers count up from 0 the first time they come into
  // view. The real value is already in the markup, so without JS, without
  // IntersectionObserver or under reduced motion the final number simply
  // stays put.
  (function wireCounters() {
    var els = document.querySelectorAll('[data-count-to]');
    if (!els.length || !('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    function run(el) {
      var target = parseInt(el.getAttribute('data-count-to'), 10);
      var t0 = null, dur = 1400;
      function step(ts) {
        if (t0 === null) t0 = ts;
        var p = Math.min((ts - t0) / dur, 1);
        el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(step);
      }
      el.textContent = '0';
      requestAnimationFrame(step);
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        run(en.target);
      });
    }, { threshold: 0.6 });
    for (var i = 0; i < els.length; i++) io.observe(els[i]);
  })();

  // ---------------------------------------------------------- mail forms --
  // Kontakt and Bewerbung post through sendEnquiry(). Native validation runs
  // first (required/type=email), so an incomplete form never sends. The
  // hidden "website" field is a honeypot; files (CV, certificates) travel as
  // base64 attachments, capped well under Vercel's 4.5 MB request limit.
  (function wireMailForms() {
    var MAX_BYTES = 3 * 1024 * 1024;
    function readFile(file) {
      return new Promise(function (resolve, reject) {
        var r = new FileReader();
        r.onload = function () { resolve({ filename: file.name, content: String(r.result).split(',')[1] || '' }); };
        r.onerror = reject;
        r.readAsDataURL(file);
      });
    }
    var forms = document.querySelectorAll('[data-mail-form]');
    Array.prototype.forEach.call(forms, function (form) {
      var shownAt = Date.now();
      var status = form.querySelector('.mail-form__status');
      var submit = form.querySelector('[type="submit"]');
      var label = submit ? submit.innerHTML : '';
      function say(text, kind) {
        if (!status) return;
        status.textContent = text;
        status.className = 'mail-form__status' + (kind ? ' is-' + kind : '');
      }
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var kind = form.getAttribute('data-mail-form');
        var subject = form.getAttribute('data-subject') || 'Anfrage';
        var key = form.getAttribute('data-subject-field');
        var keyEl = key && form.querySelector('[data-field="' + key + '"]');
        var topic = keyEl && keyEl.value.trim();
        var fields = [], files = [], replyTo = '', honey = '';
        Array.prototype.forEach.call(form.elements, function (el) {
          if (!el.name) return;
          if (el.name === 'website') { honey = el.value; return; }
          if (el.type === 'file') { Array.prototype.push.apply(files, el.files); return; }
          if (!el.value || !el.value.trim()) return;
          if (el.type === 'email') replyTo = el.value.trim();
          fields.push([el.name, el.value.trim()]);
        });
        var bytes = files.reduce(function (n, f) { return n + f.size; }, 0);
        if (files.length > 3 || bytes > MAX_BYTES) {
          say('Bitte höchstens 3 Dateien mit zusammen 3 MB anhängen – größere Unterlagen gern per E-Mail an ' + MAIL_TO + '.', 'error');
          return;
        }
        if (submit) { submit.disabled = true; submit.textContent = 'Wird gesendet …'; }
        say('');
        Promise.all(files.map(readFile)).then(function (attachments) {
          return sendEnquiry({ kind: kind, topic: topic, fields: fields, replyTo: replyTo, attachments: attachments, website: honey, elapsed: Date.now() - shownAt });
        }).then(function (result) {
          if (submit) { submit.disabled = false; submit.innerHTML = label; }
          if (result === 'sent') {
            form.reset();
            say(kind === 'bewerbung'
              ? 'Vielen Dank für Ihre Bewerbung! Sie ist bei uns eingegangen, eine Bestätigung ist unterwegs in Ihr Postfach.'
              : 'Vielen Dank! Ihre Anfrage ist bei uns eingegangen, eine Bestätigung ist unterwegs in Ihr Postfach.', 'ok');
          } else if (result === 'fallback') {
            var body = fields.map(function (f) { return f[0] + ': ' + f[1]; }).join('\n') + '\n\n—\nGesendet über oxygen-lueftungsbau.de';
            window.location.href = mailtoHref(subject + (topic ? ' – ' + topic : ''), body);
            say(files.length
              ? 'Ihr E-Mail-Programm öffnet sich mit der vorbereiteten Nachricht – bitte hängen Sie Ihre Unterlagen dort an und senden Sie sie ab.'
              : 'Ihr E-Mail-Programm öffnet sich mit der vorbereiteten Nachricht – Sie müssen sie dort nur noch absenden.', 'ok');
          } else {
            say('Das hat leider nicht geklappt. Bitte versuchen Sie es erneut oder schreiben Sie uns direkt an ' + MAIL_TO + '.', 'error');
          }
        }, function () {
          if (submit) { submit.disabled = false; submit.innerHTML = label; }
          say('Eine Datei konnte nicht gelesen werden. Bitte wählen Sie sie erneut aus.', 'error');
        });
      });
    });
  })();

  // ---------------------------------------------------------- trade icons --
  // Montageteams on /einsatzmodelle: hovering, focusing or tapping a trade
  // icon shows its card underneath; one card is always open, starting with
  // the first, so it is obvious there is something to discover.
  (function wireTrades() {
    var root = document.querySelector('[data-trades]');
    if (!root) return;
    var data = JSON.parse(root.querySelector('[data-trades-json]').textContent);
    var btns = root.querySelectorAll('[data-trade]');
    var card = root.querySelector('.trades__card');
    var title = root.querySelector('[data-trade-title]');
    var text = root.querySelector('[data-trade-text]');
    function activate(i) {
      Array.prototype.forEach.call(btns, function (b, k) {
        b.classList.toggle('is-open', k === i);
        b.setAttribute('aria-selected', String(k === i));
      });
      title.innerHTML = data[i].name;
      text.innerHTML = data[i].text;
      card.setAttribute('aria-labelledby', 'trade-' + i);
      var br = btns[i].getBoundingClientRect(), cr = card.getBoundingClientRect();
      card.style.setProperty('--arrow-x', Math.round(br.left + br.width / 2 - cr.left) + 'px');
    }
    Array.prototype.forEach.call(btns, function (b, i) {
      b.addEventListener('mouseenter', function () { activate(i); });
      b.addEventListener('focus', function () { activate(i); });
      b.addEventListener('click', function () { activate(i); });
    });
    activate(0);
    window.addEventListener('resize', function () {
      var open = root.querySelector('.trades__btn.is-open');
      activate(Math.max(0, Array.prototype.indexOf.call(btns, open)));
    });
  })();

  // ------------------------------------------------------- contact hints --
  // Two speech bubbles introduce the floating buttons: first WhatsApp, then
  // the chat, each with a short bounce. Once per visit (sessionStorage), never
  // while the cookie banner or the chat is open, gone as soon as either
  // button is used. A click on a bubble does what its button does.
  (function contactHints() {
    var wa = document.querySelector('.wa-float');
    var chat = document.getElementById('chat-toggle');
    var panel = document.getElementById('chat-panel');
    if (!wa || !chat) return;
    var KEY = 'oxy-contact-hints';
    try { if (sessionStorage.getItem(KEY)) return; } catch (e) {}
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var style = document.createElement('style');
    style.textContent =
      '.float-hint{position:fixed;z-index:61;display:flex;align-items:center;gap:.5rem;max-width:min(17rem,calc(100vw - 6.5rem));' +
        'padding:.6rem .55rem .6rem .9rem;background:#fff;color:#141414;border-radius:12px;font-size:.9rem;font-weight:600;line-height:1.3;' +
        'box-shadow:0 12px 30px -10px rgba(0,0,0,.35);opacity:0;pointer-events:none;transform:translateX(-6px);transition:opacity .25s,transform .25s;cursor:pointer}' +
      '.float-hint.is-in{opacity:1;pointer-events:auto;transform:none}' +
      '.float-hint::before{content:"";position:absolute;left:-6px;top:50%;width:12px;height:12px;background:#fff;transform:translateY(-50%) rotate(45deg);border-radius:2px}' +
      '.float-hint__x{flex:none;border:0;background:none;color:#8a8a88;font-size:1.1rem;line-height:1;padding:.15rem .3rem;cursor:pointer}' +
      '.float-hint.is-bounce,.is-hint-bounce{animation:hint-bounce .9s cubic-bezier(.3,1.6,.5,1)}' +
      '@keyframes hint-bounce{0%{translate:0 0}30%{translate:0 -10px}55%{translate:0 0}75%{translate:0 -4px}100%{translate:0 0}}' +
      '@media (prefers-reduced-motion:reduce){.float-hint.is-bounce,.is-hint-bounce{animation:none}}';
    document.head.appendChild(style);
    var bubble = document.createElement('div');
    bubble.className = 'float-hint';
    bubble.setAttribute('role', 'status');
    bubble.innerHTML = '<span class="float-hint__text"></span><button type="button" class="float-hint__x" aria-label="Hinweis schließen">×</button>';
    document.body.appendChild(bubble);
    var label = bubble.querySelector('.float-hint__text');
    var steps = [
      { el: wa, text: 'Direkt mit unserem Büro schreiben' },
      { el: chat, text: 'Hier Ihre Anfrage senden' }
    ];
    var current = null, timers = [], done = false;
    function place() {
      if (!current) return;
      var r = current.el.getBoundingClientRect();
      bubble.style.left = Math.round(r.right + 14) + 'px';
      bubble.style.top = Math.round(r.top + r.height / 2 - bubble.offsetHeight / 2) + 'px';
    }
    function bounce(el) {
      if (reduce) return;
      el.classList.remove(el === bubble ? 'is-bounce' : 'is-hint-bounce');
      void el.offsetWidth;
      el.classList.add(el === bubble ? 'is-bounce' : 'is-hint-bounce');
    }
    function show(i) {
      if (done) return;
      current = steps[i];
      label.textContent = current.text;
      place();
      bubble.classList.add('is-in');
      bounce(bubble); bounce(current.el);
    }
    function finish() {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout);
      bubble.classList.remove('is-in');
      try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
    }
    function blocked() {
      var cc = document.querySelector('.cc');
      return (cc && !cc.hidden) || (panel && !panel.hidden) || getComputedStyle(wa).display === 'none';
    }
    function run() {
      if (done) return;
      if (blocked()) { timers.push(setTimeout(run, 1500)); return; }
      show(0);
      timers.push(setTimeout(function () { show(1); }, 5000));
      timers.push(setTimeout(finish, 10500));
    }
    bubble.addEventListener('click', function (e) {
      var target = current && current.el;
      finish();
      if (target && !e.target.closest('.float-hint__x')) target.click();
    });
    wa.addEventListener('click', finish);
    chat.addEventListener('click', finish);
    window.addEventListener('resize', place);
    timers.push(setTimeout(run, 2500));
  })();

  // ------------------------------------------------------ career shortcut --
  // Each profile row preselects its position in the application form and
  // jumps there, so applying is one click from the list.
  (function wireApplyPosition() {
    var select = document.getElementById('b-position');
    var target = document.getElementById('bewerbung');
    if (!select || !target) return;
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-apply-position]');
      if (!btn) return;
      select.value = btn.getAttribute('data-apply-position');
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      var first = document.getElementById('b-vorname');
      if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, reduce ? 0 : 600);
    });
  })();

  // ---------------------------------------------------- reference filter --
  // Sector buttons above the reference grid. Hidden cards use [hidden]; the
  // live region announces how many references remain.
  (function wireRefFilter() {
    var grid = document.querySelector('[data-ref-grid]');
    if (!grid) return;
    var btns = document.querySelectorAll('[data-filter]');
    var status = document.querySelector('[data-ref-status]');
    var cards = grid.querySelectorAll('[data-cat]');
    Array.prototype.forEach.call(btns, function (btn) {
      btn.addEventListener('click', function () {
        var f = btn.getAttribute('data-filter');
        Array.prototype.forEach.call(btns, function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        var shown = 0;
        Array.prototype.forEach.call(cards, function (c) {
          var on = f === '*' || c.getAttribute('data-cat') === f;
          c.hidden = !on;
          if (on) shown++;
        });
        if (status) status.textContent = shown + ' Referenzen' + (f === '*' ? '' : ' im Bereich ' + f);
      });
    });
  })();

  // ---------------------------------------------------- resize/font guard --
  // If innerHeight reads 0 at mount (some mobile browsers mid-chrome-resize),
  // the worldflight spacer computes to 0 and the whole flight is unreachable.
  // Re-dispatch resize once the window has fully loaded and once webfonts
  // (here: none, but the hook is free) have settled, so the engine re-reads a
  // real viewport height.
  function relayout() { window.dispatchEvent(new Event('resize')); }
  window.addEventListener('load', relayout);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(relayout).catch(function () {});
  }

  // ------------------------------------------------------- reduced motion --
  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  function reduced() { return reduceMQ.matches; }

  // ------------------------------------------------------------ geometry --
  var flightEl = document.querySelector('[data-sc-mode="worldflight"]');
  var railList = document.getElementById('rail-list');
  var heroH1 = document.getElementById('hero-h1');
  if (!flightEl) return;
  var spacerEl = flightEl.querySelector('[data-sc-spacer]');

  // ------------------------------------------- Austritt/Team hard cut --
  // The engine crossfades every segment boundary by opacity, which is the
  // right call almost everywhere on this page (and the seam is already
  // tuned short) but is still visible as the team fading into existence
  // right where Austritt's empty office hands off to the same office with
  // five people in it — tried twice to make the footage itself match
  // frame-for-frame so the blend would be invisible on its own (a spliced
  // tail with a small camera/zoom mismatch, then a regeneration from
  // Austritt's exact last frame that invented a different group of
  // people entirely), neither held up. Collapsing the opacity blend
  // between just these two segments into a single-frame snap sidesteps
  // the asset problem rather than solving it.
  //
  // The outgoing segment in the engine's own crossfade math is a step, not
  // a ramp: Austritt holds at opacity 1 for virtually the whole seam and
  // only drops to 0 in the instant the seam ends, while Team (the
  // incoming segment) is the one that actually ramps continuously —
  // 0->1 scrolling down, 1->0 scrolling back up. So "mid-crossfade" here
  // means Team's opacity alone is strictly between 0 and 1 — that only
  // ever happens during this one boundary (Team is 0 before it and 1
  // after; Austritt fading in from Deckenhohlraum earlier doesn't touch
  // Team's opacity at all) — but which way to snap depends on which way
  // the reader is scrolling: snapping unconditionally toward Team (an
  // earlier version of this did) looks right scrolling down, but
  // scrolling back up it fights the engine's own fade-out the entire
  // time Team is fractional, releasing only once Team's value hits
  // exactly 0 — which can land a frame or two before Austritt's own step
  // turns back on, so the reader briefly sees neither segment at all.
  // Deriving direction from window.scrollY itself, rather than from the
  // opacity values this same code is about to overwrite, sidesteps that
  // self-referential trap and fixes both directions the same way.
  (function hardCutAustrittTeam() {
    var segAustritt = flightEl.querySelector('[data-sc-waypoint="Austritt"]');
    var segTeam = flightEl.querySelector('[data-sc-waypoint="Team"]');
    if (!segAustritt || !segTeam) return;
    var lastScrollY = window.scrollY;
    function tick() {
      var opT = parseFloat(segTeam.style.opacity);
      var scrollingDown = window.scrollY >= lastScrollY;
      lastScrollY = window.scrollY;
      if (!isNaN(opT) && opT > 0 && opT < 1) {
        if (scrollingDown) {
          segTeam.style.opacity = '1'; segTeam.style.visibility = 'visible';
          segAustritt.style.opacity = '0'; segAustritt.style.visibility = 'hidden';
        } else {
          segAustritt.style.opacity = '1'; segAustritt.style.visibility = 'visible';
          segTeam.style.opacity = '0'; segTeam.style.visibility = 'hidden';
        }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  })();

  // Five rail nodes map 1:1 onto the five flight legs. Read weights straight
  // off the markup rather than hard-coding them again, so the rail can never
  // drift out of sync with the flight it is supposed to describe.
  var segEls = flightEl.querySelectorAll('[data-sc-segment]');
  var weights = [];
  for (var i = 0; i < segEls.length; i++) {
    weights.push(parseFloat(segEls[i].getAttribute('data-sc-w')) || 1.3);
  }
  var total = weights.reduce(function (a, b) { return a + b; }, 0) || 1;
  var cum = [0];
  for (var j = 0; j < weights.length; j++) cum.push(cum[j] + weights[j]);
  // cum = [0, leg1End, leg2End, leg3End, leg4End, leg5End] in vh-weight units

  var NODE_KEYS = ['ansaugung', 'kanal', 'geraet', 'verteilung', 'auslass', 'team'];
  var bounds = cum.map(function (v) { return v / total; });

  var nodeEls = {};
  var fillEls = {};
  var btnEls = {};
  var lis = railList ? railList.querySelectorAll('.rail__node') : [];
  for (var n = 0; n < lis.length; n++) {
    var key = lis[n].getAttribute('data-key');
    nodeEls[key] = lis[n];
    var fill = lis[n].querySelector('.rail__line-fill');
    if (fill) fillEls[key] = fill;
    var btn = lis[n].querySelector('.rail__btn');
    if (btn) {
      btnEls[key] = btn;
      btn.addEventListener('click', (function (idx) {
        return function () { jumpTo(idx); };
      })(n));
    }
  }

  var top = 0;
  function measure() {
    var r = flightEl.getBoundingClientRect();
    top = r.top + window.scrollY;
  }
  measure();
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);

  // A rail click lands 40% into its leg, not at the leg's first frame: every
  // leg's copy card fades in after the leg starts, so landing on the boundary
  // showed an empty frame. The first stop stays at the very top (the hero).
  function jumpTo(nodeIndex) {
    var frac = nodeIndex === 0 ? 0 : bounds[nodeIndex] + 0.4 * (bounds[nodeIndex + 1] - bounds[nodeIndex]);
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var y = top + frac * total * vh;
    window.scrollTo({ top: y, left: 0, behavior: reduced() ? 'auto' : 'smooth' });
  }

  // -------------------------------------------------- hero kinetic split --
  // The engine's own data-sc-kinetic only wires up inside act cues, not
  // worldflight copy windows, so the hero's line-reveal is reproduced here
  // with the same markup/CSS the engine ships (.sc-split / .sc-split__i),
  // driven by the opacity the engine already writes on #hero-copy every
  // frame — no duplicate window math.
  var heroUnits = null;
  function splitLines(el) {
    if (el.__split) return el.__split;
    // A <br> in the markup is a forced line break ("Oxygen / Lüftungsbau");
    // everything else wraps where the browser wraps it.
    var words = [];
    Array.prototype.forEach.call(el.childNodes, function (n) {
      if (n.nodeName === 'BR') { words.push('\n'); return; }
      (n.textContent || '').split(/\s+/).filter(Boolean).forEach(function (w) { words.push(w); });
    });
    el.textContent = '';
    var probes = [], forceBreak = false;
    words.forEach(function (w) {
      if (w === '\n') { forceBreak = true; return; }
      if (probes.length) el.appendChild(document.createTextNode(' '));
      var s = document.createElement('span');
      s.textContent = w;
      s.__break = forceBreak;
      forceBreak = false;
      el.appendChild(s);
      probes.push(s);
    });
    var lines = [], cur = null, lastTop = null;
    probes.forEach(function (s) {
      var t = s.offsetTop;
      if (lastTop === null || s.__break || Math.abs(t - lastTop) > 1) { cur = []; lines.push(cur); lastTop = t; }
      cur.push(s.textContent);
    });
    el.textContent = '';
    var units = [];
    lines.forEach(function (ws, li) {
      var mask = document.createElement('span');
      mask.className = 'sc-split sc-split--line';
      var inner = document.createElement('span');
      inner.className = 'sc-split__i';
      inner.textContent = ws.join(' ');
      mask.appendChild(inner);
      el.appendChild(mask);
      if (li < lines.length - 1) el.appendChild(document.createTextNode(' '));
      units.push(inner);
    });
    el.classList.add('sc-is-split');
    el.__split = units;
    return units;
  }
  function smooth(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  if (heroH1 && !reduced()) {
    heroUnits = splitLines(heroH1);
  }
  var heroCopyEl = document.getElementById('hero-copy');

  // --------------------------------------------------------------- frame --
  var raf = null;
  function frame() {
    raf = null;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var y = window.scrollY || window.pageYOffset;
    var t = Math.min(Math.max((y - top) / Math.max(vh, 1), 0), total);
    var pr = t / total;

    // release — flip the pinned stage from fixed to absolute the instant
    // the spacer's own bottom edge has scrolled up to the bottom of the
    // viewport, so the real <footer> after #flug can scroll into view. See
    // the CSS note on body.sc-flight-released in index.html for why this is
    // absolute+bottom-anchored rather than inset:0.
    //
    // Measured against live getBoundingClientRect, not a vh-multiplied
    // threshold (y >= top + total*vh): mobile Safari grows window.innerHeight
    // by the address-bar height once it auto-hides mid-scroll, but the
    // engine deliberately freezes the spacer's own pixel height against that
    // same class of resize (scrollcraft.js's "ignore URL-bar-only height
    // changes" guard) so the page does not jump under the reader's thumb. A
    // vh-multiplied threshold computed with the new, larger vh could then
    // exceed what the frozen-height spacer can ever satisfy, so the release
    // condition was never met and the reader hit the real end of the
    // document while the stage was still pinned fixed over it — scrolling
    // further did nothing, which read as the page being stuck right at the
    // closing card. Comparing two live rects instead of a rect to a
    // recomputed vh guarantees they are always measured on the same ruler.
    var released = spacerEl ? spacerEl.getBoundingClientRect().bottom <= vh : y >= top + total * vh;
    document.body.classList.toggle('sc-flight-released', released);

    // rail
    for (var k = 0; k < NODE_KEYS.length; k++) {
      var key = NODE_KEYS[k];
      var from = bounds[k], to = bounds[k + 1];
      var el = nodeEls[key];
      if (!el) continue;
      var isActive = pr >= from && pr < to;
      var isDone = pr >= to;
      el.classList.toggle('is-active', isActive);
      el.classList.toggle('is-done', isDone && !isActive);
      if (btnEls[key]) btnEls[key].setAttribute('aria-current', isActive ? 'step' : 'false');
      if (fillEls[key]) {
        var span = Math.max(to - from, 0.0001);
        var localFill = Math.min(Math.max((pr - from) / span, 0), 1) * 100;
        fillEls[key].style.setProperty('--fill', localFill.toFixed(1) + '%');
      }
    }

    // hero kinetic reveal, piggybacking on the engine's own opacity write
    if (heroUnits && heroCopyEl) {
      var vis = parseFloat(heroCopyEl.style.opacity);
      if (isNaN(vis)) vis = 0;
      var n = heroUnits.length;
      for (var u = 0; u < n; u++) {
        var uStart = (u / Math.max(n, 1)) * 0.62;
        var uv = smooth((vis - uStart) / (1 - 0.62 + 0.001));
        heroUnits[u].style.opacity = uv.toFixed(3);
        heroUnits[u].style.transform = 'translate3d(0,' + ((1 - uv) * 100).toFixed(2) + '%,0)';
      }
    }
  }
  function onScroll() {
    if (raf == null) raf = requestAnimationFrame(frame);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
})();
