/* 銀家 EnJoy 通行證 v2（四站共用）
 * 放在 https://enjoycare.tw/pass/enjoy-pass.js，由各站的「通行證載入器」在點頭像時才載入（Lazy Load）。
 * 這支程式不碰任何一站的登入流程，也不載入 Firebase SDK；讀寫資料都透過各站提供的 window.EnjoyPassHost：
 *   site: 'course' | 'map' | 'news' | 'town'
 *   user(): 目前登入的正式會員（Firebase User），沒登入或試玩回 null
 *   get(path): 讀一份文件，回傳資料或 null；set(path, data): 合併寫入（merge）
 *   signOut(): 登出；fallback(): 通行證載入失敗時打開各站原本的會員選單
 *   isBig() / setBig(on): 各站大字模式；applyHome(cityKey): 家鄉縣市套用（選用）
 *   cached(): 這一站已經讀過的 users/{uid}（選用，省一次讀取）
 * 資料：users/{uid}（四站共用）＋ players/{uid}（樂活小鎮，只有本人讀得到）。
 * 版本：見 EnjoyPass.version。改版時一併改各站載入器的 ?v= 版本號。
 */
(function () {
  'use strict';
  if (window.EnjoyPass && window.EnjoyPass.version) return;
  var VERSION = '2.0.0';
  var TOWN = 'https://play.enjoycare.tw/';
  var SITES = {
    course: { name: '長照課程', url: 'https://course.enjoycare.tw/', color: '#0E7490', soft: '#ECFEFF' },
    map: { name: '長照地圖', url: 'https://map.enjoycare.tw/', color: '#0F766E', soft: '#ECFDF5' },
    news: { name: '長照日報', url: 'https://news.enjoycare.tw/', color: '#C2410C', soft: '#FFF7ED' },
    town: { name: '樂活小鎮', url: TOWN, color: '#8A5A00', soft: '#FFF8E6' }
  };
  // 22 縣市（代號與樂活小鎮背景代號相同）
  var CITIES = [['taipei', '臺北市'], ['newtaipei', '新北市'], ['keelung', '基隆市'], ['taoyuan', '桃園市'], ['hsinchu_city', '新竹市'], ['hsinchu_county', '新竹縣'],
    ['miaoli', '苗栗縣'], ['taichung', '臺中市'], ['changhua', '彰化縣'], ['nantou', '南投縣'], ['yunlin', '雲林縣'], ['chiayi_city', '嘉義市'], ['chiayi_county', '嘉義縣'],
    ['tainan', '臺南市'], ['kaohsiung', '高雄市'], ['pingtung', '屏東縣'], ['yilan', '宜蘭縣'], ['hualien', '花蓮縣'], ['taitung', '臺東縣'], ['penghu', '澎湖縣'],
    ['kinmen', '金門縣'], ['matsu', '連江縣（馬祖）']];
  var CITY_NAME = {}; CITIES.forEach(function (c) { CITY_NAME[c[0]] = c[1]; });
  var BG_NAME = { christmas: '聖誕節慶', cny: '農曆新年', snow: '白雪聖誕', summer: '夏日樂活小鎮', nycu: '陽明交通大學', phuket: '泰國普吉島', hongkong: '香港維港' };
  CITIES.forEach(function (c) { BG_NAME[c[0]] = c[1]; });

  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var ymd = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  function defaultBg() { var d = new Date(), m = d.getMonth() + 1, day = d.getDate(); if (m === 12 || m === 1) return 'christmas'; if (m === 2) return 'cny'; return 'summer'; }
  function provider(u) {
    var p = ((u && u.providerData && u.providerData[0]) || {}).providerId || '';
    if (/line/i.test(p)) return 'line'; if (/google/i.test(p)) return 'google'; return p ? 'other' : 'other';
  }
  // 樂活小鎮：等級公式與小鎮相同（lvNeed = 60 + 40 × min(L, 30)）
  function lvOf(xp) { var L = 1, cur = xp || 0; while (cur >= 60 + 40 * Math.min(L, 30)) { cur -= 60 + 40 * Math.min(L, 30); L++; } return L; }
  function townSummary(p) {
    if (!p) return null;
    var lv = p.lv && typeof p.lv === 'object' ? lvOf(p.lv.xp || 0) : 1;
    var bgUse = p.bg && p.bg.use && p.bg.use !== 'base' ? p.bg.use : defaultBg();
    var mon = new Date(); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
    var ws = ymd(mon), days = 0;
    if (p.brain && p.brain.days) for (var k in p.brain.days) if (k >= ws) days++;
    return {
      coins: p.coins || 0, lv: lv, streak: (p.sign && p.sign.streak) || 0, bg: bgUse, nick: p.nickname || '',
      play: [['🀄', '麻將', (p.stats && p.stats.rounds) || 0, '局'], ['♟️', '象棋', (p.xq && p.xq.games) || 0, '盤'], ['🐟', '水族館', (p.aq && p.aq.fish && p.aq.fish.length) || 0, '條魚'],
        ['⚫', '五子棋', (p.go && p.go.games) || 0, '盤'], ['💎', '消消樂', Math.max(0, ((p.m3 && p.m3.lv) || 1) - 1), '關']],
      brain: days
    };
  }
  function lists(d) {
    d = d || {};
    var c = (d.courseData && d.courseData.savedItems) || [];
    var m = (d.mapData && d.mapData.favoriteMeta) || [];
    var n = (d.newsData && d.newsData.savedItems) || [];
    return {
      course: c.map(function (x) { return { t: x.title || x.id, s: x.sub || '', u: x.url || SITES.course.url }; }),
      map: m.map(function (x) { return { t: x.name || x.id, s: [x.county, x.district, x.subtype].filter(Boolean).join('・'), u: x.url || SITES.map.url }; }),
      news: n.map(function (x) { return { t: x.title || x.id, s: x.sub || '', u: x.url || SITES.news.url }; })
    };
  }

  // ---------- 樣式（全部以 ep- 開頭，不影響各站） ----------
  function css() {
    if (document.getElementById('ep-css')) return;
    var s = document.createElement('style'); s.id = 'ep-css';
    s.textContent = [
      '.ep-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(28,25,23,.55);display:flex;align-items:center;justify-content:center;padding:12px;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;-webkit-text-size-adjust:100%}',
      '.ep-box{background:#fff;color:#292524;width:100%;max-width:520px;max-height:92vh;display:flex;flex-direction:column;border-radius:22px;box-shadow:0 20px 60px rgba(0,0,0,.3);overflow:hidden;font-size:18px;line-height:1.5}',
      '.ep-box.big{font-size:21px}',
      '.ep-box.big .ep-hd{font-size:18px}',
      '.ep-hd{display:flex;align-items:center;gap:12px;padding:14px 16px;border-bottom:1px solid #eee;background:var(--ep-soft)}',
      '.ep-logo{flex:none;width:44px;height:44px;border-radius:12px;background:var(--ep-c);color:#fff;font-weight:900;font-size:22px;display:flex;align-items:center;justify-content:center}',
      '.ep-hd h2{margin:0;font-size:1.15em;font-weight:900;flex:1;min-width:0}',
      '.ep-hd small{display:block;font-size:.72em;color:#78716c;font-weight:500}',
      '.ep-x{flex:none;min-height:48px;padding:0 14px;border-radius:999px;border:2px solid #d6d3d1;background:#fff;font:inherit;font-size:.9em;font-weight:800;color:#44403c;cursor:pointer}',
      '.ep-bd{overflow-y:auto;padding:14px 16px 18px;-webkit-overflow-scrolling:touch}',
      '.ep-me{display:flex;align-items:center;gap:12px;padding:12px;border-radius:16px;background:var(--ep-soft);border:2px solid var(--ep-line)}',
      '.ep-me img,.ep-me .ep-av{flex:none;width:64px;height:64px;border-radius:50%;object-fit:cover;background:#e7e5e4;display:flex;align-items:center;justify-content:center;font-size:30px}',
      '.ep-me b{display:block;font-size:1.15em;overflow-wrap:anywhere}',
      '.ep-pv{display:inline-block;margin-top:2px;padding:1px 10px;border-radius:999px;font-size:.78em;font-weight:800;color:#fff;background:#78716c}',
      '.ep-pv.line{background:#06C755}.ep-pv.google{background:#4285F4}',
      '.ep-tipline{margin:8px 0 0;font-size:.82em;color:#57534e;line-height:1.5}',
      '.ep-kpi{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}',
      '.ep-kpi div{border:2px solid #e7e5e4;border-radius:14px;padding:8px 4px;text-align:center;background:#fafaf9}',
      '.ep-kpi b{display:block;font-size:1.5em;line-height:1.2;color:var(--ep-c)}',
      '.ep-kpi span{font-size:.78em;color:#57534e}',
      '.ep-tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:4px 0 10px}',
      '@media (min-width:560px){.ep-tabs{grid-template-columns:repeat(4,1fr)}}',
      '.ep-tabs button{min-height:52px;border-radius:14px;border:2px solid #e7e5e4;background:#fff;font:inherit;font-size:.9em;font-weight:800;color:#44403c;cursor:pointer;white-space:nowrap}',
      '.ep-tabs button.on{background:var(--ep-c);border-color:var(--ep-c);color:#fff}',
      '.ep-row{display:flex;align-items:center;gap:10px;min-height:56px;padding:8px 12px;margin-bottom:8px;border:2px solid #e7e5e4;border-radius:14px;text-decoration:none;color:inherit;background:#fff}',
      '.ep-row:active{background:var(--ep-soft)}',
      '.ep-row div{flex:1;min-width:0}',
      '.ep-row b{display:block;font-size:.95em;line-height:1.35;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}',
      '.ep-row small{display:block;color:#78716c;font-size:.78em}',
      '.ep-row i{flex:none;font-style:normal;font-weight:900;color:var(--ep-c);white-space:nowrap}',
      '.ep-empty{padding:16px;text-align:center;color:#78716c;border:2px dashed #e7e5e4;border-radius:14px;font-size:.9em}',
      '.ep-more{display:block;text-align:center;margin:4px 0 8px;font-weight:800;color:var(--ep-c)}',
      '.ep-town{border:2px solid #f0dca8;background:#fffaf0;border-radius:16px;padding:12px}',
      '.ep-town .ep-bg{display:flex;gap:10px;align-items:center;margin-bottom:10px}',
      '.ep-town .ep-bg img{width:46%;max-width:200px;border-radius:10px;aspect-ratio:480/206;object-fit:cover;background:#eee}',
      '.ep-town .ep-stat{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px}',
      '.ep-town .ep-stat div{background:#fff;border-radius:12px;padding:6px 2px;text-align:center;border:1px solid #f0dca8}',
      '.ep-town .ep-stat b{display:block;font-size:1.25em;color:#8a5a00}',
      '.ep-town .ep-stat span{font-size:.75em;color:#6b5236}',
      '.ep-games{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:10px}',
      '.ep-games div{background:#fff;border-radius:12px;padding:6px 10px;border:1px solid #f0dca8;font-size:.88em}',
      '.ep-btn{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;min-height:52px;border-radius:14px;border:none;background:var(--ep-c);color:#fff;font:inherit;font-weight:900;text-decoration:none;cursor:pointer;box-sizing:border-box}',
      '.ep-btn.town{background:#E2A93B;color:#3a2600}',
      '.ep-btn.ghost{background:#fff;color:#44403c;border:2px solid #d6d3d1}',
      '.ep-sec{margin-top:14px;border:2px solid #e7e5e4;border-radius:16px;padding:0 12px;background:#fafaf9}',
      '.ep-sec>summary{min-height:52px;display:flex;align-items:center;font-weight:900;cursor:pointer;list-style:none}',
      '.ep-sec>summary::-webkit-details-marker{display:none}',
      '.ep-sec>summary::after{content:"▾";margin-left:auto;color:#a8a29e}',
      '.ep-sec[open]>summary::after{content:"▴"}',
      '.ep-f{margin:0 0 12px}',
      '.ep-f label{display:block;font-weight:800;font-size:.9em;margin-bottom:4px}',
      '.ep-f input,.ep-f select{width:100%;box-sizing:border-box;min-height:50px;border:2px solid #d6d3d1;border-radius:12px;padding:6px 12px;font:inherit;font-size:.95em;background:#fff;color:#292524}',
      '.ep-f small{display:block;color:#78716c;font-size:.78em;margin-top:3px}',
      '.ep-seg{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
      '.ep-seg button{min-height:50px;border-radius:12px;border:2px solid #d6d3d1;background:#fff;font:inherit;font-weight:800;cursor:pointer;color:#44403c}',
      '.ep-seg button.on{background:var(--ep-c);color:#fff;border-color:var(--ep-c)}',
      '.ep-note{font-size:.82em;color:#57534e;line-height:1.6;margin:0 0 12px}',
      '.ep-out{display:block;margin:16px auto 0;min-height:48px;padding:0 24px;border-radius:999px;border:2px solid #a8a29e;background:#fff;font:inherit;font-size:.9em;font-weight:800;color:#44403c;cursor:pointer}',
      '.ep-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483001;background:#292524;color:#fff;padding:12px 18px;border-radius:14px;font-size:17px;font-family:inherit;max-width:90vw;text-align:center}',
      '.ep-load{padding:30px;text-align:center;color:#78716c}'
    ].join('\n');
    document.head.appendChild(s);
  }
  // 由通行證改大字時，先做記號，避免各站載入器把這次點擊當成「玩家自己按大字」又寫一次雲端
  function applyBig(H, on) { if (!H.setBig) return; H.__epSet = 1; try { H.setBig(on); } catch (e) { } setTimeout(function () { H.__epSet = 0; }, 900); }
  function toast(t) {
    var e = document.createElement('div'); e.className = 'ep-toast'; e.textContent = t; document.body.appendChild(e);
    setTimeout(function () { e.remove(); }, 2800);
  }

  var S = { tab: null };
  function close() { var o = document.getElementById('ep-ov'); if (o) o.remove(); document.removeEventListener('keydown', onKey); }
  function onKey(e) { if (e.key === 'Escape') close(); }

  async function open(H) {
    var u = H.user && H.user(); if (!u) { if (H.fallback) H.fallback(); return; }
    var site = SITES[H.site] || SITES.course;
    css();
    close();
    var ov = document.createElement('div'); ov.id = 'ep-ov'; ov.className = 'ep-ov';
    ov.style.setProperty('--ep-c', site.color); ov.style.setProperty('--ep-soft', site.soft); ov.style.setProperty('--ep-line', site.color + '33');
    ov.innerHTML = '<div class="ep-box" role="dialog" aria-modal="true" aria-label="銀家 EnJoy 通行證"><div class="ep-hd"><div class="ep-logo">銀</div><h2>銀家 EnJoy 通行證<small>四站共用一個帳號</small></h2><button class="ep-x" data-k="x">✕ 關閉</button></div><div class="ep-bd"><p class="ep-load">讀取中…</p></div></div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    ov.querySelector('[data-k=x]').addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    var box = ov.querySelector('.ep-box');
    try { if (H.isBig && H.isBig()) box.classList.add('big'); } catch (e) { }
    var doc = null, player = null;
    try {
      var r = await Promise.all([
        (H.cached && H.cached()) ? Promise.resolve(H.cached()) : H.get('users/' + u.uid).catch(function () { return null; }),
        H.get('players/' + u.uid).catch(function () { return null; })
      ]);
      doc = r[0] || {}; player = r[1];
    } catch (e) { doc = {}; }
    if (!document.getElementById('ep-ov')) return;
    render(H, u, site, box, doc, player);
  }

  function render(H, u, site, box, d, player) {
    var prof = d.profile || {}, L = lists(d), T = townSummary(player);
    var pv = provider(u), pvTxt = pv === 'line' ? 'LINE 登入' : pv === 'google' ? 'Google 登入' : '已登入';
    var name = prof.customNickname || (T && T.nick) || d.displayName || u.displayName || '銀家會員';
    var total = L.course.length + L.map.length + L.news.length;
    var credit = (d.courseData && (d.courseData.creditTotal || d.courseData.creditsEarned)) || 0;
    var k2 = H.site === 'course' ? ['<b>' + credit + '<small style="font-size:.5em">/120</small></b><span>換證積分</span>'] : [T ? '<b>' + T.coins + '</b><span>小鎮銀幣</span>' : '<b>—</b><span>小鎮銀幣</span>'];
    var k3 = T ? '<b>' + T.streak + '</b><span>連續簽到天數</span>' : '<b>—</b><span>連續簽到天數</span>';
    if (!S.tab) S.tab = H.site === 'map' ? 'map' : H.site === 'news' ? 'news' : H.site === 'town' ? 'town' : 'course';
    var tip = pv === 'line' ? '建議以後都用 LINE 登入，換手機紀錄也不會不見。' : pv === 'google' ? '你目前用 Google 登入。以後請都用 Google 登入，才看得到同一份紀錄。' : '';
    var tabs = [['course', '收藏課程', L.course.length], ['map', '收藏機構', L.map.length], ['news', '收藏新聞', L.news.length], ['town', '樂活小鎮', null]];
    var av = u.photoURL ? '<img src="' + esc(u.photoURL) + '" alt="" referrerpolicy="no-referrer">' : '<div class="ep-av">🙂</div>';
    var bd = box.querySelector('.ep-bd');
    bd.innerHTML =
      '<div class="ep-me">' + av + '<div style="min-width:0"><b>' + esc(name) + '</b><span class="ep-pv ' + pv + '">' + pvTxt + '</span>' + (tip ? '<p class="ep-tipline">' + tip + '</p>' : '') + '</div></div>' +
      '<div class="ep-kpi"><div><b>' + total + '</b><span>四站總收藏</span></div><div>' + k2[0] + '</div><div>' + k3 + '</div></div>' +
      '<div class="ep-tabs">' + tabs.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (S.tab === t[0] ? 'on' : '') + '">' + t[1] + (t[2] != null ? ' ' + t[2] : '') + '</button>'; }).join('') + '</div>' +
      '<div class="ep-list"></div>' +
      settingsHTML(prof) +
      '<button class="ep-out" data-k="out">登出銀家帳號</button>';
    var listEl = bd.querySelector('.ep-list');
    function drawList() {
      bd.querySelectorAll('.ep-tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === S.tab); });
      if (S.tab === 'town') { listEl.innerHTML = townHTML(T); return; }
      var arr = L[S.tab], sname = { course: '長照課程', map: '長照地圖', news: '長照日報' }[S.tab], home = SITES[S.tab === 'news' ? 'news' : S.tab].url;
      if (!arr.length) { listEl.innerHTML = '<div class="ep-empty">還沒有收藏。到「' + sname + '」點 🔖 收藏，就會出現在這裡。</div><a class="ep-more" href="' + home + '" target="_blank" rel="noopener">前往' + sname + ' ↗</a>'; return; }
      listEl.innerHTML = arr.slice(0, 30).map(function (x) {
        return '<a class="ep-row" href="' + esc(x.u) + '" target="_blank" rel="noopener"><div><b>' + esc(x.t) + '</b>' + (x.s ? '<small>' + esc(x.s) + '</small>' : '') + '</div><i>前往 ↗</i></a>';
      }).join('') + (arr.length > 30 ? '<a class="ep-more" href="' + home + '" target="_blank" rel="noopener">看全部 ' + arr.length + ' 筆 ↗</a>' : '');
    }
    drawList();
    bd.querySelectorAll('.ep-tabs button').forEach(function (b) { b.addEventListener('click', function () { S.tab = b.dataset.t; drawList(); }); });
    bindSettings(H, u, bd, d, box);
    bd.querySelector('[data-k=out]').addEventListener('click', async function () {
      if (!confirm('確定要登出銀家帳號嗎？\n登出後四站的收藏仍保存在雲端，下次登入就回來了。')) return;
      try { await H.signOut(); } catch (e) { }
      close(); toast('已登出');
    });
  }

  function townHTML(T) {
    if (!T) return '<div class="ep-town"><p style="margin:0 0 10px">你還沒去過樂活小鎮。用同一個帳號登入，就能在這裡看到銀幣、等級和各館紀錄。</p><a class="ep-btn town" href="' + TOWN + '" target="_blank" rel="noopener">前往樂活小鎮 ↗</a></div>';
    return '<div class="ep-town"><div class="ep-bg"><img src="' + TOWN + 'assets/bg/th/' + esc(T.bg) + '.webp" alt=""><div><b>' + esc(BG_NAME[T.bg] || '小鎮背景') + '</b><br><small>目前的小鎮背景</small></div></div>' +
      '<div class="ep-stat"><div><b>' + T.coins + '</b><span>銀幣</span></div><div><b>Lv ' + T.lv + '</b><span>樂活等級</span></div><div><b>' + T.brain + '</b><span>本週動腦天數</span></div></div>' +
      '<div class="ep-games">' + T.play.map(function (g) { return '<div>' + g[0] + ' ' + g[1] + ' <b>' + g[2] + '</b> ' + g[3] + '</div>'; }).join('') + '</div>' +
      '<a class="ep-btn town" href="' + TOWN + '" target="_blank" rel="noopener">前往樂活小鎮繼續玩 ↗</a></div>';
  }

  function settingsHTML(prof) {
    var big = prof.fontScale === 'large';
    return '<details class="ep-sec"><summary>⚙️ 個人設定（四站共用）</summary>' +
      '<div class="ep-f"><label for="ep-nick">顯示暱稱</label><input id="ep-nick" maxlength="8" placeholder="例如：王伯伯、阿美姐" value="' + esc(prof.customNickname || '') + '"><small>最多 8 個字；不會改到 LINE 或 Google 的原本名字</small></div>' +
      '<div class="ep-f"><label for="ep-city">家鄉縣市</label><select id="ep-city"><option value="">（還沒選）</option>' + CITIES.map(function (c) { return '<option value="' + c[0] + '"' + (prof.homeCity === c[0] ? ' selected' : '') + '>' + c[1] + '</option>'; }).join('') + '</select>' +
      '<small>' + (prof.homeGift ? '已領家鄉背景：' + esc(CITY_NAME[prof.homeGift] || '') + '（家鄉背景只送一次）' : '第一次選家鄉，樂活小鎮免費送你那個縣市的小鎮背景（永久）；長照地圖也會先打開這個縣市') + '</small></div>' +
      '<div class="ep-f"><label>字的大小</label><div class="ep-seg"><button data-fs="normal" class="' + (big ? '' : 'on') + '">標準</button><button data-fs="large" class="' + (big ? 'on' : '') + '">放大</button></div><small>四站登入後都會照這個設定</small></div>' +
      '<button class="ep-btn" data-k="save">儲存設定</button><div style="height:12px"></div></details>';
  }
  function bindSettings(H, u, bd, d, box) {
    var fs = (d.profile && d.profile.fontScale) || 'normal';
    bd.querySelectorAll('[data-fs]').forEach(function (b) {
      b.addEventListener('click', function () {
        fs = b.dataset.fs; bd.querySelectorAll('[data-fs]').forEach(function (x) { x.classList.toggle('on', x === b); });
        box.classList.toggle('big', fs === 'large');
      });
    });
    bd.querySelector('[data-k=save]').addEventListener('click', async function () {
      var nick = bd.querySelector('#ep-nick').value.trim().slice(0, 8), city = bd.querySelector('#ep-city').value;
      var prof = d.profile || {}, patch = { customNickname: nick, fontScale: fs, updatedAt: new Date().toISOString() };
      if (city) patch.homeCity = city;
      var firstHome = city && !prof.homeGift;
      try {
        await H.set('users/' + u.uid, { profile: patch });
        d.profile = Object.assign({}, prof, patch);
        try { localStorage.setItem('ep_fs', fs); } catch (e) { }
        applyBig(H, fs === 'large');
        if (city && city !== prof.homeCity && H.applyHome) { try { H.applyHome(city, CITY_NAME[city]); } catch (e) { } }
        toast(firstHome ? '已儲存！下次進樂活小鎮，就會收到「' + CITY_NAME[city] + '」背景' : '設定已儲存，四站都會套用');
      } catch (e) { toast('儲存沒有成功，請稍後再試'); }
    });
  }

  // 登入後套用四站共用設定（字的大小、家鄉縣市）：只在雲端設定和這台裝置上次套用的不同時才改，避免蓋掉你在這一站自己按的大字
  async function boot(H) {
    var u = H.user && H.user(); if (!u) return null;
    var d = null;
    try { d = (H.cached && H.cached()) || await H.get('users/' + u.uid); } catch (e) { }
    var p = (d && d.profile) || {};
    try {
      var last = localStorage.getItem('ep_fs');
      if (p.fontScale && p.fontScale !== last && H.setBig) { applyBig(H, p.fontScale === 'large'); localStorage.setItem('ep_fs', p.fontScale); }
      // 家鄉縣市：每次載入都交給各站決定要不要套用（例如地圖只在還沒選縣市、網址沒指定時才套用）
      if (p.homeCity && H.applyHome) H.applyHome(p.homeCity, CITY_NAME[p.homeCity]);
    } catch (e) { }
    return d;
  }
  // 各站自己的「大字」按鈕被按時，把結果記回雲端，讓其他站也一致
  async function saveFont(H) {
    var u = H.user && H.user(); if (!u || !H.isBig || H.__epSet) return;
    var fs = H.isBig() ? 'large' : 'normal';
    try { localStorage.setItem('ep_fs', fs); await H.set('users/' + u.uid, { profile: { fontScale: fs } }); } catch (e) { }
  }

  window.EnjoyPass = { version: VERSION, open: open, close: close, boot: boot, saveFont: saveFont, CITIES: CITIES };
})();
