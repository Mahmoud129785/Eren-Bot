/* Eren install site — client. No framework, no build step. */
(function () {
  'use strict';
  document.documentElement.classList.add('js');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- language ---------- */
  var AR = {
    'nav.install': 'التنصيب', 'nav.commands': 'الأوامر', 'nav.status': 'الحالة', 'nav.telegram': 'تليجرام',
    'hero.eyebrow': 'أتمتة واتساب', 'hero.w1': 'نصّب', 'hero.w2': 'في ثلاث', 'hero.w3': 'خطوات.',
    'hero.lede': 'بوت واتساب كامل للجروبات والقنوات — أوامر، تحميل، ميديا، إدارة — بيشتغل على رقم لوحده ومتربط برقمك. بدون كارت وبدون طابور.',
    'cta.start': 'ابدأ التنصيب', 'cta.telegram': 'نصّب من تليجرام',
    'meta.1k': 'الجلسة', 'meta.1v': 'رقمك انت', 'meta.2k': 'الاستضافة', 'meta.2v': 'أي سيرفر وأي بورت',
    'meta.3k': 'لو البوت فصل', 'meta.3v': 'التنصيب لسه شغال',
    'ticker.label': 'أوامر',
    'what.title': 'متعمول للتنصيب، مش للشرح.',
    'what.body': 'تلات حاجات بتحدد لو التنصيب هينجح: جلسة مين، والموقع بيرد ولا لأ لو البوت فصل، والاسم اللي على الصفحة هو نفس الاسم اللي البوت بيستخدمه. التلاتة متعالجين هنا.',
    'card1.t': 'جلسة لوحدك', 'card1.b': 'البوت بيتزاوج برقمك وبيحفظ مفاتيحه على السيرفر. مفيش حاجة مستضافة لك، ومفيش حاجة منك بتطلع من الديسك.',
    'card2.t': 'بيتنصب والبوت فاصل', 'card2.b': 'الموقع وبوت تليجرام بيشتغلوا كعمليات لوحدهم. لو الجزء بتاع واتساب فصل، طلبات التنصيب لسه بتتقبل.',
    'card3.t': 'اسم واحد في مكان واحد', 'card3.b': 'الاسم اللي فوق بيتقرأ من ملف الإعدادات مع كل طلب. غيّره هناك والصفحة بتتغير، بدون إعادة بناء.',
    'inst.title': 'التنصيب',
    'inst.body': 'اقرأ التلات خطوات، وبعدها اطلب كود الاقتران تحت. الكود بيربط رقمك بجلسة جديدة على السيرفر.',
    'form.label': 'رقم واتساب، دولي، بدون +', 'form.hint': 'كود الدولة الأول، أرقام بس. مثال: 201064519768',
    'form.submit': 'اطلب كود الاقتران', 'form.codeNote': 'اكتبه في واتساب من الأجهزة المرتبطة، بعدها الربط برقم الهاتف.',
    'panel.title': 'الاقتران بيمشي إزاي',
    'panel.1': 'افتح واتساب على تليفونك.', 'panel.2': 'الإعدادات، بعدها الأجهزة المرتبطة.',
    'panel.3': 'اختر الربط برقم الهاتف.', 'panel.4': 'اكتب التمانية حروف اللي هنا.',
    'cmd.title': 'الأوامر', 'cmd.body': 'الأقسام اللي البوت بيرد عليها. الأسماء والبريفكس من قايمة البلوجنات بتاعته.',
    'st.title': 'الحالة المباشرة', 'st.body': 'بتتقرأ من السيرفر، مش مكتوبة بإيد. مسار التنصيب بيفضل مفتوح لو الواتساب مش متصل.',
    'st.site': 'موقع التنصيب', 'st.up': 'شغال', 'st.siteSmall': 'بيخدم الصفحة دي',
    'st.bot': 'بوت واتساب', 'st.telegram': 'بوت تليجرام', 'st.queue': 'جلسات جاهزة',
    'st.queueSmall': 'اتزاوجت ومستنية البوت', 'st.tag': 'ملاحظة',
    'st.offline': 'بوت واتساب مش متصل دلوقتي. تقدر تطلب كود اقتران من هنا أو من تليجرام، والجلسة بتتعمل وبتشتغل لما البوت يرجع.',
    'tg.title': 'نفس التنصيب، في تليجرام.', 'tg.body': 'شات واحد، بدون متصفح. بيعطيك الخطوات وكود الاقتران وحالة بوت واتساب، وبيكمل شغل لو بوت واتساب مش شغال.',
    'tg.cta': 'افتح بوت تليجرام', 'tg.note': 'الاشتراك في القناة مطلوب قبل ما البوت يرد. اشترك وبعدها اضغط Start.',
    'tg.panelTitle': 'بيرد على إيه', 'tg.c1': 'ترحيب وزرارين المهمين', 'tg.c2': 'التلات خطوات وبعدها كود اقتران',
    'tg.c3': 'الموقع، بوت واتساب، الجلسات', 'tg.c4': 'أقسام الأوامر', 'tg.c5': 'كل حاجة في رسالة واحدة',
    'foot.note': 'بوت واتساب للجروبات والقنوات. بيتنصب على رقمك وبيتقعد على سيرفرك.',
    'foot.channels': 'القنوات', 'foot.install': 'التنصيب', 'foot.made': 'MADE BY johan',
    'status.online': 'متصل', 'status.offline': 'مش متصل', 'status.unknown': 'غير معروف',
    'form.sending': 'بنجهز الكود...', 'form.err': 'ماحصلش. اتأكد من الرقم وجرب تاني.',
    'dom.label': 'عنوان مجاني تحت vexeldev.bond', 'dom.hint': 'حروف إنجليزي صغيرة وأرقام وشرطة. الريكورد بيتعمل لوحده، مفيش حاجة تظبطها عند مزود الدومين.',
    'dom.submit': 'اعمل العنوان', 'dom.note': 'البلوك ده بيتحط في Caddyfile على سيرفرك، وكادي هتطلع الشهادة للعنوان الجديد لوحدها.',
    'dom.panelTitle': 'بيمشي إزاي', 'dom.p1': 'تختار اسم من هنا.', 'dom.p2': 'الريكورد بيتعمل في اللحظة وبيشاور على السيرفر ده.',
    'dom.p3': 'تلصق البلوك في كادي.', 'dom.p4': 'الشهادة بتطلع تلقائي.', 'dom.wait': 'بنسجل العنوان...',
    'dom.busy': 'الاسم ده مش متاح أو مش صالح.', 'dom.fail': 'الخدمة مش رادة دلوقتي، جرب بعد شوية.',
    'form.ok': 'الكود جاهز. اكتبه في واتساب.'
  };
  var EN = {};
  function collectEN() {
    $$('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      if (!(k in EN)) EN[k] = el.textContent.trim();
    });
  }
  var lang = 'en';
  function applyLang(next) {
    lang = next;
    var dict = next === 'ar' ? AR : EN;
    $$('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      if (dict[k]) el.textContent = dict[k];
    });
    document.documentElement.lang = next;
    document.documentElement.dir = next === 'ar' ? 'rtl' : 'ltr';
    document.body.dir = next === 'ar' ? 'rtl' : 'ltr';
    $('#langBtn').textContent = next === 'ar' ? 'EN' : 'AR';
    try { localStorage.setItem('eren.lang', next); } catch (e) {}
  }

  /* ---------- chrome ---------- */
  function chrome() {
    var nav = $('#nav'), bar = $('#progress');
    function onScroll() {
      var y = window.scrollY || document.documentElement.scrollTop;
      nav.classList.toggle('stuck', y > 8);
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (h > 0 ? Math.min(100, (y / h) * 100) : 0) + '%';
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    $$('.reveal').forEach(function (el) { io.observe(el); });

    $('#langBtn').addEventListener('click', function () {
      applyLang(lang === 'ar' ? 'en' : 'ar');
    });
  }

  /* ---------- data ---------- */
  function getJSON(url) {
    return fetch(url, { headers: { accept: 'application/json' } }).then(function (r) {
      if (!r.ok) throw new Error(url + ' ' + r.status);
      return r.json();
    });
  }

  function renderSteps(data) {
    var host = $('#steps');
    if (!data || !data.steps || !data.steps.length) return;
    host.innerHTML = '';
    data.steps.forEach(function (s, i) {
      var el = document.createElement('div');
      el.className = 'step';
      var code = s.code ? '<div class="codeblock"><button class="copy" type="button">copy</button><code>' + esc(s.code) + '</code></div>' : '';
      el.innerHTML = '<div class="n">' + String(i + 1).padStart(2, '0') + '</div><div><h3>' +
        esc(lang === 'ar' && s.title_ar ? s.title_ar : s.title) + '</h3><p>' +
        esc(lang === 'ar' && s.body_ar ? s.body_ar : s.body) + '</p>' + code + '</div>';
      host.appendChild(el);
    });
    $$('.codeblock .copy', host).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var text = btn.parentNode.querySelector('code').textContent;
        navigator.clipboard.writeText(text).then(function () {
          btn.textContent = 'copied';
          setTimeout(function () { btn.textContent = 'copy'; }, 1600);
        });
      });
    });
  }

  function renderCommands(data) {
    var host = $('#cmds');
    if (!data || !data.groups || !data.groups.length) { host.style.display = 'none'; return; }
    host.innerHTML = '';
    data.groups.forEach(function (g) {
      var el = document.createElement('div');
      el.className = 'cmd-group';
      var chips = (g.commands || []).map(function (c) {
        return '<span class="chip">' + esc(c) + '</span>';
      }).join('');
      el.innerHTML = '<h3>' + esc(lang === 'ar' && g.name_ar ? g.name_ar : g.name) + '</h3><div class="cmd-list">' + chips + '</div>';
      host.appendChild(el);
    });
  }

  function renderTicker(data) {
    var list = $('#tickerList');
    if (!data || !data.groups || !data.groups.length) { $('#ticker').style.display = 'none'; return; }
    var all = [];
    data.groups.forEach(function (g) { (g.commands || []).forEach(function (c) { all.push(c); }); });
    if (all.length < 8) { $('#ticker').style.display = 'none'; return; }
    var items = all.slice(0, 26);
    var html = items.concat(items).map(function (c, i) {
      return '<li><span class="idx">' + String((i % items.length) + 1).padStart(2, '0') + '</span><span class="cmd">' + esc(c) + '</span></li>';
    }).join('');
    list.innerHTML = html;
  }

  function setPulse(el, state) {
    el.classList.remove('on', 'off');
    if (state === 'online') el.classList.add('on');
    else if (state === 'offline') el.classList.add('off');
  }

  function renderStatus(s) {
    var bot = s.bot && s.bot.state ? s.bot.state : 'unknown';
    var tg = s.telegram && s.telegram.state ? s.telegram.state : 'unknown';
    $('#botVal').textContent = t('status.' + bot) || bot;
    $('#botSmall').textContent = s.bot && s.bot.pid ? 'pid ' + s.bot.pid : (s.bot && s.bot.note ? s.bot.note : '');
    setPulse($('#botPulse'), bot);
    $('#tgVal').textContent = t('status.' + tg) || tg;
    $('#tgSmall').textContent = s.telegram && s.telegram.handle ? '@' + s.telegram.handle : (s.telegram && s.telegram.note ? s.telegram.note : '');
    setPulse($('#tgPulse'), tg);
    $('#queueVal').textContent = (s.sessions && s.sessions.ready != null) ? s.sessions.ready : '—';
    $('#siteSmall').textContent = 'up ' + (s.uptime_h || 0) + 'h · port ' + (s.port || '—');
    $('#offlineBanner').classList.toggle('show', bot !== 'online');
    if (s.name) {
      var shown = s.name.display || s.name.name;
      if (shown) {
        $('#brandName').textContent = shown;
        $('#footName').textContent = shown;
        $('#heroName').textContent = shown;
        $('#brandMark').textContent = shown.trim().charAt(0);
        document.title = shown + ' — Install';
      }
    }
  }

  function t(key) {
    return (lang === 'ar' ? AR : EN)[key] || '';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- pairing ---------- */
  function pairing() {
    var btn = $('#pairBtn'), input = $('#num'), msg = $('#msg'), box = $('#codeBox');
    function show(kind, text) {
      msg.className = 'msg show ' + kind;
      msg.textContent = text;
    }
    function reset() {
      msg.className = 'msg';
      box.style.display = 'none';
      btn.disabled = false;
    }
    btn.addEventListener('click', function () {
      var num = (input.value || '').replace(/\D/g, '');
      if (num.length < 8 || num.length > 15) {
        show('err', lang === 'ar' ? 'اكتب الرقم دولي بالأرقام بس.' : 'Enter the number in international format, digits only.');
        return;
      }
      reset();
      btn.disabled = true;
      show('wait', t('form.sending'));
      fetch('/api/install', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ number: num })
      }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, body: j }; }); })
        .then(function (res) {
          if (!res.ok || !res.body.ok) {
            btn.disabled = false;
            show('err', (res.body && res.body.error) ? res.body.error : t('form.err'));
            return;
          }
          $('#codeOut').textContent = res.body.code || '';
          box.style.display = 'block';
          show('ok', t('form.ok'));
          btn.disabled = false;
        })
        .catch(function () {
          btn.disabled = false;
          show('err', t('form.err'));
        });
    });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') btn.click(); });
  }

  /* ---------- address the site runs on ---------- */
  function addressBlock() {
    var nameEl = $('#domName'), stateEl = $('#domState'), out = $('#domOut');
    if (!nameEl || !stateEl) return;
    var copy = $('#domOut .copy');
    if (copy) copy.addEventListener('click', function () {
      navigator.clipboard.writeText($('#domCaddy').textContent).then(function () {
        copy.textContent = 'copied';
        setTimeout(function () { copy.textContent = 'copy'; }, 1600);
      });
    });
    function render(d) {
      if (!d || !d.configured) {
        nameEl.style.display = 'none';
        out.style.display = 'none';
        stateEl.textContent = lang === 'ar'
          ? 'الموقع شغال على العنوان اللي في المتصفح.'
          : 'The site is live on the address in your browser.';
        return;
      }
      nameEl.textContent = d.fqdn || '';
      nameEl.style.display = 'block';
      if (d.registered) {
        stateEl.textContent = lang === 'ar' ? 'الريكورد موجود ومشاور على السيرفر ده.' : 'The record exists and points at this server.';
        $('#domCaddy').textContent = d.caddy || '';
        out.style.display = 'block';
      } else {
        stateEl.textContent = d.error || (lang === 'ar' ? 'مش قادر أسجل الاسم.' : 'Could not register the name.');
        out.style.display = 'none';
      }
    }
    // العنوان اللي المستخدم فاتح منه الموقع فعلًا — مفيش أي سب-دومين ولا API خارجي
    if (nameEl) { nameEl.textContent = window.location.origin; nameEl.style.display = 'block'; }
    if (out) out.style.display = 'none';
    stateEl.textContent = lang === 'ar'
      ? 'الموقع شغال على العنوان ده. افتحه من أي متصفح على الشبكة أو من الإنترنت لو البورت مفتوح.'
      : 'The site is live on this address. Open it from any browser on the network, or from the internet if the port is open.';
  }

  /* ---------- boot ---------- */
  function boot() {
    collectEN();
    chrome();
    pairing();
    addressBlock();
    var saved = null;
    try { saved = localStorage.getItem('eren.lang'); } catch (e) {}
    if (saved === 'ar') applyLang('ar');

    getJSON('/api/steps').then(function (d) { renderSteps(d); }).catch(function () {});
    getJSON('/api/commands').then(function (d) { renderCommands(d); renderTicker(d); }).catch(function () {
      $('#cmds').style.display = 'none';
      $('#ticker').style.display = 'none';
    });
    getJSON('/api/status').then(renderStatus).catch(function () {});
    setInterval(function () { getJSON('/api/status').then(renderStatus).catch(function () {}); }, 20000);
    getJSON('/api/telegram').then(function (d) {
      if (d && d.url) { $('#tgLink').href = d.url; }
      else { $('#tgLink').style.display = 'none'; }
    }).catch(function () { $('#tgLink').style.display = 'none'; });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
