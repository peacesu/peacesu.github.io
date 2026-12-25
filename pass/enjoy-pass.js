/* 銀家 EnJoy 通行證 v2（四站共用）
 * 放在 https://enjoycare.tw/pass/enjoy-pass.js，由各站的「通行證載入器」在點頭像時才載入（Lazy Load）。
 * 這支程式不碰任何一站的登入流程，也不載入 Firebase SDK；讀寫資料都透過各站提供的 window.EnjoyPassHost：
 *   site: 'course' | 'map' | 'news' | 'town'
 *   user(): 目前登入的正式會員（Firebase User），沒登入或試玩回 null
 *   get(path): 讀一份文件，回傳資料或 null；set(path, data): 合併寫入（merge）
 *   signOut(): 登出；fallback(): 通行證載入失敗時打開各站原本的會員選單
 *   isBig() / setBig(on): 各站大字模式；applyHome(cityKey): 家鄉縣市套用（選用）
 *   cached(): 這一站已經讀過的 users/{uid}（選用；登入後套用設定時用，打開通行證時只在讀不到雲端才用）
 * 資料：users/{uid}（四站共用）＋ players/{uid}（樂活小鎮，只有本人讀得到）。
 * 版本：見 EnjoyPass.version。改版只要更新這一支；各站載入器的 ?v= 不用跟著改（拿到的都是最新檔，舊快取約 10 分鐘會更新）。
 */
(function () {
  'use strict';
  if (window.EnjoyPass && window.EnjoyPass.version) return;
  var VERSION = '2.3.0';
  var TOWN = 'https://play.enjoycare.tw/', MAIL = 'peacesu@muse.ai';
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
  var BG_NAME = { christmas: '聖誕節慶', cny: '農曆新年', snow: '白雪聖誕', summer: '夏日樂活小鎮', nycu: '陽明交通大學', hsnu: '師大附中', phuket: '泰國普吉島', hongkong: '香港維港' };
  CITIES.forEach(function (c) { BG_NAME[c[0]] = c[1]; });

  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  // 網址一定要是 http(s) 開頭才能點；不是就改連到那一站的首頁
  var link = function (u, home) { u = String(u == null ? '' : u).trim(); return /^https?:\/\//i.test(u) ? u : home; };
  var arr0 = function (x) { return Array.isArray(x) ? x.filter(function (i) { return i && typeof i === 'object'; }) : []; };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var ymd = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  function defaultBg() { var d = new Date(), m = d.getMonth() + 1, day = d.getDate(); if (m === 12 || m === 1) return 'christmas'; if (m === 2) return 'cny'; return 'summer'; }
  function provider(u) {
    var p = ((u && u.providerData && u.providerData[0]) || {}).providerId || '';
    if (/line/i.test(p)) return 'line'; if (/google/i.test(p)) return 'google'; return p ? 'other' : 'other';
  }
  // 樂活小鎮：等級公式與小鎮相同（lvNeed = 60 + 40 × min(L, 30)）
  function lvOf(xp) { var L = 1, cur = Number(xp); if (!isFinite(cur)) cur = 0; while (L < 999 && cur >= 60 + 40 * Math.min(L, 30)) { cur -= 60 + 40 * Math.min(L, 30); L++; } return L; }
  function townSummary(p) {
    if (!p) return null;
    var lv = p.lv && typeof p.lv === 'object' ? lvOf(p.lv.xp || 0) : 1;
    var bgUse = p.bg && p.bg.use && p.bg.use !== 'base' && /^[\w-]+$/.test(p.bg.use) ? p.bg.use : defaultBg();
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
    var c = arr0(d.courseData && d.courseData.savedItems);
    var m = arr0(d.mapData && d.mapData.favoriteMeta); if (!m.length) m = arr0(d.mapData && d.mapData.savedItems);
    var n = arr0(d.newsData && d.newsData.savedItems);
    return {
      course: c.map(function (x) { return { t: x.title || x.id, s: x.sub || '', u: link(x.url, SITES.course.url) }; }),
      map: m.map(function (x) { return { t: x.name || x.title || x.id, s: [x.county, x.district, x.subtype].filter(Boolean).join('・') || x.sub || '', u: link(x.url, SITES.map.url) }; }),
      news: n.map(function (x) { return { t: x.title || x.id, s: x.sub || '', u: link(x.url, SITES.news.url) }; })
    };
  }

  // ---------- 樣式（全部以 ep- 開頭，不影響各站） ----------
  // ---------- 視覺：v2.1 會員卡風格（行動版由下往上滑出的面板；電腦版置中對話框） ----------
  var BRAND = { c: '#1E5488', d: '#0B2C4D', soft: '#EEF3F9', gold: '#C99A4A' };   // 與總入口 enjoycare.tw 相同
  var DARK = { course: '#0B4F63', map: '#0B5A52', news: '#9A3412', town: '#6B4500' };
  var ICON = {
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14z"/><path d="M8 7h8M8 11h6"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/></svg>',
    news: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/></svg>',
    town: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01M15 9h.01"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>'
  };
  var fmt = function (n) { return Number(n || 0).toLocaleString('zh-TW'); };
  // 由通行證改大字時，先做記號，避免各站載入器把這次點擊當成「玩家自己按大字」又寫一次雲端
  function applyBig(H, on) { if (!H.setBig) return; H.__epSet = 1; try { H.setBig(on); } catch (e) { } setTimeout(function () { H.__epSet = 0; }, 900); }

  function css() {
    if (document.getElementById('ep-css')) return;
    var s = document.createElement('style'); s.id = 'ep-css';
    s.textContent = [
      '.ep-ov{box-sizing:border-box;position:fixed;inset:0;z-index:2147483000;background:rgba(17,24,39,.5);display:flex;align-items:flex-end;justify-content:center;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei","Heiti TC",system-ui,sans-serif;-webkit-text-size-adjust:100%;animation:ep-fade .18s ease-out}',
      '@media (min-width:640px){.ep-ov{align-items:center;padding:24px}}',
      '@keyframes ep-fade{from{opacity:0}}@keyframes ep-up{from{transform:translateY(40px);opacity:.4}}',
      '.ep-box{position:relative;background:#F6F5F2;color:#1C1917;width:100%;max-width:min(480px,100%);max-height:94%;display:flex;flex-direction:column;border-radius:28px 28px 0 0;box-shadow:0 -8px 40px rgba(0,0,0,.18);overflow:hidden;font-size:17px;line-height:1.5;animation:ep-up .24s cubic-bezier(.2,.8,.2,1)}',
      '@media (min-width:640px){.ep-box{border-radius:28px;box-shadow:0 24px 70px rgba(0,0,0,.28)}}',
      '.ep-box.big{font-size:20px}',
      '.ep-box *{box-sizing:border-box}',
      '.ep-grab{width:44px;height:5px;border-radius:3px;background:#D6D3D1;margin:10px auto 0;flex:none}',
      '@media (min-width:640px){.ep-grab{display:none}}',
      '.ep-hd{display:flex;align-items:center;gap:10px;padding:10px 16px 10px 20px;flex:none;font-size:17px}',
      '.ep-mark{flex:none;width:30px;height:30px;border-radius:9px;background:var(--ep-d);box-shadow:inset 0 0 0 1.5px var(--ep-gold);color:#fff;font-weight:900;font-size:16px;display:flex;align-items:center;justify-content:center}',
      '.ep-hd h2{margin:0;font-size:19px;font-weight:800;letter-spacing:.02em;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.ep-x{flex:none;display:inline-flex;align-items:center;gap:4px;height:44px;padding:0 14px 0 12px;border-radius:999px;border:0;background:#E7E5E4;color:#292524;font:inherit;font-size:16px;font-weight:800;cursor:pointer}',
      '.ep-x svg{width:16px;height:16px}',
      '.ep-bd{overflow-y:auto;padding:4px 16px 24px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}',
      /* 會員卡 */
      '.ep-card{position:relative;overflow:hidden;border-radius:22px;padding:18px 18px 16px;color:#fff;background:linear-gradient(135deg,var(--ep-c) 0%,var(--ep-d) 100%);box-shadow:0 10px 24px -10px var(--ep-d)}',
      '.ep-card::before{content:"";position:absolute;right:-60px;top:-70px;width:220px;height:220px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.22),rgba(255,255,255,0) 70%)}',
      '.ep-card::after{content:"銀家 EnJoy";position:absolute;right:16px;top:14px;font-size:12px;font-weight:800;letter-spacing:.12em;color:var(--ep-gold)}',
      '.ep-card{border:1px solid rgba(201,154,74,.45)}',
      '.ep-av{border-color:var(--ep-gold)!important}',
      '.ep-who{position:relative;display:flex;align-items:center;gap:14px}',
      '.ep-av{flex:none;width:60px;height:60px;border-radius:50%;object-fit:cover;border:3px solid rgba(255,255,255,.85);background:rgba(255,255,255,.25);display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:900;color:#fff}',
      '.ep-name{font-size:1.3em;font-weight:900;line-height:1.25;overflow-wrap:anywhere}',
      '.ep-chip{display:inline-flex;align-items:center;gap:6px;margin-top:4px;padding:3px 10px;border-radius:999px;background:rgba(255,255,255,.2);font-size:.8em;font-weight:700}',
      '.ep-chip i{width:8px;height:8px;border-radius:50%;background:#4ADE80;box-shadow:0 0 0 2px rgba(255,255,255,.35)}',
      '.ep-chip.google i{background:#93C5FD}',
      '.ep-stats{position:relative;display:grid;grid-template-columns:repeat(3,1fr);margin-top:16px;padding-top:14px;border-top:1px solid rgba(255,255,255,.25)}',
      '.ep-stats div{text-align:center;min-width:0}',
      '.ep-stats div+div{border-left:1px solid rgba(255,255,255,.25)}',
      '.ep-stats b{display:block;font-size:1.45em;font-weight:900;line-height:1.15;font-variant-numeric:tabular-nums;white-space:nowrap}',
      '.ep-stats b small{font-size:.55em;font-weight:700;opacity:.8}',
      '.ep-stats span{display:block;font-size:.76em;opacity:.88;margin-top:2px;white-space:nowrap}',
      '.ep-tip{display:flex;gap:8px;align-items:flex-start;margin:10px 4px 0;font-size:.82em;color:#57534E;line-height:1.5}',
      '.ep-tip svg{flex:none;width:18px;height:18px;margin-top:2px;color:var(--ep-c)}',
      /* 分頁 */
      '.ep-h3{margin:22px 4px 10px;font-size:.82em;font-weight:800;color:#78716C;letter-spacing:.08em}',
      '.ep-tabs{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
      '.ep-tab{display:flex;align-items:center;gap:10px;min-height:60px;padding:8px 12px;border-radius:18px;border:2px solid transparent;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.06);font:inherit;color:#292524;cursor:pointer;text-align:left}',
      '.ep-tab .ic{flex:none;width:36px;height:36px;border-radius:11px;display:flex;align-items:center;justify-content:center;background:var(--ep-soft);color:var(--ep-c)}',
      '.ep-tab .ic svg{width:20px;height:20px}',
      '.ep-tab b{flex:1;min-width:0;font-size:.95em;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.ep-tab em{flex:none;font-style:normal;min-width:28px;height:28px;padding:0 8px;border-radius:999px;background:#F5F5F4;color:#57534E;font-size:.82em;font-weight:900;display:flex;align-items:center;justify-content:center;font-variant-numeric:tabular-nums}',
      '.ep-tab.on{border-color:var(--ep-c);background:var(--ep-soft)}',
      '.ep-tab.on .ic{background:var(--ep-c);color:#fff}',
      '.ep-tab.on em{background:var(--ep-c);color:#fff}',
      /* 清單 */
      '.ep-list{margin-top:12px}',
      '.ep-group{background:#fff;border-radius:18px;box-shadow:0 1px 2px rgba(0,0,0,.06);overflow:hidden}',
      '.ep-row{display:flex;align-items:center;gap:12px;min-height:68px;padding:10px 14px;text-decoration:none;color:inherit}',
      '.ep-row+.ep-row{border-top:1px solid #F0EEEC}',
      '.ep-row:active{background:var(--ep-soft)}',
      '.ep-row .ic{flex:none;width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:var(--ep-soft);color:var(--ep-c)}',
      '.ep-row .ic svg{width:20px;height:20px}',
      '.ep-row div{flex:1;min-width:0}',
      '.ep-row b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:1em;font-weight:800;line-height:1.35}',
      '.ep-row small{display:block;color:#78716C;font-size:.8em;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.ep-row .go{flex:none;width:22px;height:22px;color:#A8A29E}',
      '.ep-empty{background:#fff;border-radius:18px;padding:22px 18px;text-align:center;color:#57534E;box-shadow:0 1px 2px rgba(0,0,0,.06)}',
      '.ep-empty p{margin:0 0 14px;font-size:.92em}',
      '.ep-link{display:inline-flex;align-items:center;gap:4px;min-height:44px;padding:0 18px;border-radius:999px;background:var(--ep-soft);color:var(--ep-c);font-weight:800;text-decoration:none}',
      '.ep-link svg{width:18px;height:18px}',
      '.ep-more{display:flex;justify-content:center;margin-top:10px}',
      /* 樂活小鎮 */
      '.ep-town{background:#fff;border-radius:18px;box-shadow:0 1px 2px rgba(0,0,0,.06);overflow:hidden}',
      '.ep-banner{position:relative;aspect-ratio:480/206;background:#E7E5E4 center/cover no-repeat}',
      '.ep-banner::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 45%,rgba(0,0,0,.55))}',
      '.ep-banner span{position:absolute;left:14px;bottom:10px;z-index:1;color:#fff;font-weight:900;font-size:1.05em;text-shadow:0 1px 3px rgba(0,0,0,.4)}',
      '.ep-banner small{display:block;font-size:.72em;font-weight:700;opacity:.9}',
      '.ep-tstat{display:grid;grid-template-columns:repeat(3,1fr);padding:12px 6px;border-bottom:1px solid #F0EEEC}',
      '.ep-tstat div{text-align:center}',
      '.ep-tstat div+div{border-left:1px solid #F0EEEC}',
      '.ep-tstat b{display:block;font-size:1.3em;font-weight:900;color:#8A5A00;font-variant-numeric:tabular-nums;line-height:1.2}',
      '.ep-tstat span{font-size:.76em;color:#78716C}',
      '.ep-game{display:flex;align-items:center;gap:12px;min-height:52px;padding:6px 16px}',
      '.ep-game+.ep-game{border-top:1px solid #F5F5F4}',
      '.ep-game i{flex:none;font-style:normal;font-size:22px;width:28px;text-align:center}',
      '.ep-game span{flex:1;font-weight:700}',
      '.ep-game b{font-variant-numeric:tabular-nums;font-weight:900}',
      '.ep-game small{color:#78716C;margin-left:4px;font-size:.8em}',
      '.ep-cta{display:flex;align-items:center;justify-content:center;gap:6px;min-height:56px;margin:12px;border-radius:16px;background:#E2A93B;color:#3A2600;font-weight:900;text-decoration:none;font-size:1.02em}',
      '.ep-cta svg{width:20px;height:20px}',
      /* 設定 */
      '.ep-sec{margin-top:22px;background:#fff;border-radius:18px;box-shadow:0 1px 2px rgba(0,0,0,.06);overflow:hidden}',
      '.ep-sec>summary{display:flex;align-items:center;gap:12px;min-height:60px;padding:8px 14px;font-weight:800;cursor:pointer;list-style:none}',
      '.ep-sec>summary::-webkit-details-marker{display:none}',
      '.ep-sec>summary .ic{flex:none;width:36px;height:36px;border-radius:11px;background:#F5F5F4;color:#57534E;display:flex;align-items:center;justify-content:center}',
      '.ep-sec>summary .ic svg{width:20px;height:20px}',
      '.ep-sec>summary span{flex:1}',
      '.ep-sec>summary .go{flex:none;width:22px;height:22px;color:#A8A29E;transition:transform .2s}',
      '.ep-sec[open]>summary .go{transform:rotate(90deg)}',
      '.ep-box .go svg,.ep-box .ic svg{display:block;width:100%;height:100%}',
      '.ep-tab .ic svg,.ep-row .ic svg,.ep-sec>summary .ic svg{width:20px;height:20px}',
      '.ep-form{padding:4px 16px 18px;border-top:1px solid #F0EEEC}',
      '.ep-f{margin:14px 0 0}',
      '.ep-f label{display:block;font-weight:800;font-size:.9em;margin-bottom:6px}',
      '.ep-f input,.ep-f select{width:100%;min-height:52px;border:1.5px solid #D6D3D1;border-radius:14px;padding:6px 14px;font:inherit;font-size:1em;background:#FAFAF9;color:#1C1917;-webkit-appearance:none;appearance:none}',
      '.ep-f select{background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%2378716C%27 stroke-width=%272.4%27 stroke-linecap=%27round%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 14px center;background-size:20px;padding-right:44px}',
      '.ep-f input:focus,.ep-f select:focus{outline:none;border-color:var(--ep-c);box-shadow:0 0 0 4px var(--ep-soft);background-color:#fff}',
      '.ep-f small{display:block;color:#78716C;font-size:.8em;margin-top:6px;line-height:1.5}',
      '.ep-seg{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border-radius:16px;background:#F0EEEC}',
      '.ep-seg button{min-height:48px;border-radius:12px;border:0;background:transparent;font:inherit;font-weight:800;cursor:pointer;color:#57534E}',
      '.ep-seg button.on{background:#fff;color:#1C1917;box-shadow:0 1px 3px rgba(0,0,0,.12)}',
      '.ep-seg button+button{font-size:1.12em}',
      '.ep-btn{display:flex;align-items:center;justify-content:center;width:100%;min-height:56px;margin-top:18px;border-radius:16px;border:0;background:var(--ep-c);color:#fff;font:inherit;font-weight:900;cursor:pointer}',
      '.ep-out{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:56px;margin-top:14px;border-radius:18px;border:0;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.06);font:inherit;font-weight:800;color:#B91C1C;cursor:pointer}',
      '.ep-out svg{width:20px;height:20px}',
      '.ep-foot{margin:14px 0 0;text-align:center;font-size:.75em;color:#A8A29E}',
      '.ep-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:2147483001;background:#1C1917;color:#fff;padding:14px 20px;border-radius:16px;font-size:17px;font-family:inherit;max-width:90vw;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.25);animation:ep-up .2s ease-out}',
      '.ep-off{background:#FFF1F0;border:2px solid #E5A19A;border-radius:18px;padding:14px 16px;margin:0 0 14px;color:#5B1A14;font-size:17px;line-height:1.6}',
      '.ep-off b{display:block;font-size:18px}.ep-off p{margin:6px 0 0}.ep-off a{color:#8A1F14;font-weight:700}',
      '.ep-offwrap{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(15,23,42,.5);font-family:-apple-system,BlinkMacSystemFont,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif}',
      '.ep-offbox{background:#fff;border-radius:22px;padding:18px;max-width:440px;width:100%;max-height:86vh;overflow:auto}',
      '.ep-offbox button{width:100%;min-height:54px;border:0;border-radius:16px;background:#1E5488;color:#fff;font-family:inherit;font-size:18px;font-weight:800;cursor:pointer}',
      '.ep-load{padding:60px 0;text-align:center;color:#78716C}',
      '.ep-load i{display:block;width:34px;height:34px;margin:0 auto 12px;border-radius:50%;border:3px solid #E7E5E4;border-top-color:var(--ep-c);animation:ep-spin .8s linear infinite}',
      '@keyframes ep-spin{to{transform:rotate(360deg)}}',
      '@media (prefers-reduced-motion:reduce){.ep-ov,.ep-box,.ep-toast{animation:none}.ep-load i{animation-duration:2s}}'
    ].join('\n');
    document.head.appendChild(s);
  }
  function toast(t) {
    var e = document.createElement('div'); e.className = 'ep-toast'; e.setAttribute('role', 'status'); e.textContent = t; document.body.appendChild(e);
    setTimeout(function () { e.remove(); }, 2800);
  }

  var S = { tab: null };
  // 手機上如果網頁本身比螢幕寬（有東西超出右邊），fixed 的遮罩會跟著變寬，通行證就會往右偏。
  // 改用「看得到的畫面」（visualViewport）來定位遮罩，任何一站都置中。
  function fitView(ov) {
    var vv = window.visualViewport; if (!vv) return;
    var f = function () { ov.style.left = vv.offsetLeft + 'px'; ov.style.top = vv.offsetTop + 'px'; ov.style.width = vv.width + 'px'; ov.style.height = vv.height + 'px'; ov.style.right = 'auto'; ov.style.bottom = 'auto'; };
    f(); vv.addEventListener('resize', f); vv.addEventListener('scroll', f); S.unfit = function () { vv.removeEventListener('resize', f); vv.removeEventListener('scroll', f); };
  }
  function close() { var o = document.getElementById('ep-ov'); if (o) o.remove(); if (S.unfit) { S.unfit(); S.unfit = null; } document.removeEventListener('keydown', onKey); try { document.documentElement.style.overflow = S.ovf || ''; } catch (e) { } }
  function onKey(e) { if (e.key === 'Escape') close(); }

  // 打開通行證一律讀雲端最新的收藏和設定；網路不好或等超過 5 秒，才用這一站先前讀過的
  function fresh(H, u) {
    var old = function () { try { return (H.cached && H.cached()) || null; } catch (e) { return null; } };
    var wait = new Promise(function (_, no) { setTimeout(no, 5000); });
    var get = Promise.resolve().then(function () { return H.get('users/' + u.uid); });
    return (old() ? Promise.race([get, wait]) : get).then(function (d) { return d || old(); }).catch(old);
  }

  async function open(H) {
    var u = H.user && H.user(); if (!u) { if (H.fallback) H.fallback(); return; }
    var site = SITES[H.site] || SITES.course;
    css();
    close();
    var ov = document.createElement('div'); ov.id = 'ep-ov'; ov.className = 'ep-ov';
    // 通行證是四站共用的「銀家」會員卡：一律用銀家總品牌色（深藏青＋金），不跟著各站的顏色變
    ov.style.setProperty('--ep-c', BRAND.c); ov.style.setProperty('--ep-d', BRAND.d); ov.style.setProperty('--ep-soft', BRAND.soft); ov.style.setProperty('--ep-gold', BRAND.gold);
    ov.innerHTML = '<div class="ep-box" role="dialog" aria-modal="true" aria-label="銀家 EnJoy 通行證"><div class="ep-grab"></div><div class="ep-hd"><div class="ep-mark">銀</div><h2>銀家通行證</h2><button class="ep-x" data-k="x" aria-label="關閉通行證">' + ICON.x + '關閉</button></div><div class="ep-bd"><div class="ep-load"><i></i>讀取中…</div></div></div>';
    document.body.appendChild(ov);
    S.ovf = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
    fitView(ov);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    ov.querySelector('[data-k=x]').addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    var box = ov.querySelector('.ep-box');
    try { if (H.isBig && H.isBig()) box.classList.add('big'); } catch (e) { }
    var doc = null, player = null, off = '';
    try {
      var r = await Promise.all([
        fresh(H, u),
        H.get('players/' + u.uid).catch(function () { return null; }),
        siteOff(H, u, true)
      ]);
      doc = r[0] || {}; player = r[1]; off = r[2];
    } catch (e) { doc = {}; }
    if (!document.getElementById('ep-ov')) return;
    render(H, u, site, box, doc, player);
    if (off) box.querySelector('.ep-bd').insertAdjacentHTML('afterbegin', offHTML(off));
  }

  function render(H, u, site, box, d, player) {
    var prof = d.profile || {}, L = lists(d), T = townSummary(player);
    var pv = provider(u), pvTxt = pv === 'line' ? 'LINE 會員' : pv === 'google' ? 'Google 會員' : '銀家會員';
    var nameOf = function () { return (d.profile || {}).customNickname || (T && T.nick) || d.displayName || u.displayName || '銀家會員'; }, name = nameOf();
    var total = L.course.length + L.map.length + L.news.length;
    var credit = (d.courseData && (d.courseData.creditTotal || d.courseData.creditsEarned)) || 0;
    var mid = H.site === 'course' ? '<b>' + fmt(credit) + '<small> / 120</small></b><span>換證積分</span>' : '<b>' + (T ? fmt(T.coins) : '—') + '</b><span>小鎮銀幣</span>';
    if (!S.tab) S.tab = H.site === 'map' ? 'map' : H.site === 'news' ? 'news' : H.site === 'town' ? 'town' : 'course';
    var tip = pv === 'line' ? '建議以後都用 LINE 登入，換手機紀錄也不會不見。' : pv === 'google' ? '你目前用 Google 登入。以後請都用 Google 登入，才看得到同一份紀錄。' : '';
    var tabs = [['course', '收藏課程', L.course.length, ICON.book], ['map', '收藏機構', L.map.length, ICON.home], ['news', '收藏新聞', L.news.length, ICON.news], ['town', '樂活小鎮', null, ICON.town]];
    var first = function () { return Array.from(String(nameOf()).trim())[0] || '銀'; };
    var photo = link(u.photoURL, '');
    var av = photo ? '<img class="ep-av" src="' + esc(photo) + '" alt="" referrerpolicy="no-referrer">' : '<div class="ep-av">' + esc(first()) + '</div>';
    var bd = box.querySelector('.ep-bd');
    bd.innerHTML =
      '<div class="ep-card"><div class="ep-who">' + av + '<div style="min-width:0"><div class="ep-name">' + esc(name) + '</div><span class="ep-chip ' + pv + '"><i></i>' + pvTxt + '</span></div></div>' +
      '<div class="ep-stats"><div><b>' + fmt(total) + '</b><span>四站收藏</span></div><div>' + mid + '</div><div><b>' + (T ? fmt(T.streak) : '—') + '<small> 天</small></b><span>連續簽到</span></div></div></div>' +
      (tip ? '<p class="ep-tip">' + ICON.info + '<span>' + tip + '</span></p>' : '') +
      '<h3 class="ep-h3">我的銀家</h3>' +
      '<div class="ep-tabs" role="tablist">' + tabs.map(function (t) { return '<button class="ep-tab' + (S.tab === t[0] ? ' on' : '') + '" role="tab" aria-selected="' + (S.tab === t[0]) + '" data-t="' + t[0] + '"><span class="ic">' + t[3] + '</span><b>' + t[1] + '</b>' + (t[2] != null ? '<em>' + t[2] + '</em>' : '') + '</button>'; }).join('') + '</div>' +
      '<div class="ep-list"></div>' +
      settingsHTML(prof) +
      '<button class="ep-out" data-k="out">' + ICON.out + '登出銀家帳號</button>' +
      '<p class="ep-foot">日報・地圖・課程・小鎮　共用一個帳號</p>' +
      '<p class="ep-foot" style="margin-top:4px"><a href="https://enjoycare.tw/privacy.html" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;min-height:48px;padding:0 12px;color:var(--ep-c);font-size:1.2em;font-weight:700">隱私權說明</a></p>';
    // 頭像圖片讀不到時，改顯示名字的第一個字
    var img = bd.querySelector('img.ep-av');
    if (img) img.addEventListener('error', function () { var t = document.createElement('div'); t.className = 'ep-av'; t.textContent = first(); img.replaceWith(t); });
    var listEl = bd.querySelector('.ep-list');
    var KIND_IC = { course: ICON.book, map: ICON.home, news: ICON.news };
    function drawList() {
      bd.querySelectorAll('.ep-tab').forEach(function (b) { var on = b.dataset.t === S.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
      if (S.tab === 'town') { listEl.innerHTML = townHTML(T); return; }
      var arr = L[S.tab], sname = { course: '長照課程', map: '長照地圖', news: '長照日報' }[S.tab], home = SITES[S.tab].url;
      if (!arr.length) { listEl.innerHTML = '<div class="ep-empty"><p>還沒有收藏。到「' + sname + '」按 🔖 收藏，就會出現在這裡。</p><a class="ep-link" href="' + home + '" target="_blank" rel="noopener">前往' + sname + ICON.chev + '</a></div>'; return; }
      listEl.innerHTML = '<div class="ep-group">' + arr.slice(0, 30).map(function (x) {
        return '<a class="ep-row" href="' + esc(x.u) + '" target="_blank" rel="noopener"><span class="ic">' + KIND_IC[S.tab] + '</span><div><b>' + esc(x.t) + '</b>' + (x.s ? '<small>' + esc(x.s) + '</small>' : '') + '</div><span class="go">' + ICON.chev + '</span></a>';
      }).join('') + '</div>' + (arr.length > 30 ? '<div class="ep-more"><a class="ep-link" href="' + home + '" target="_blank" rel="noopener">看全部 ' + arr.length + ' 筆' + ICON.chev + '</a></div>' : '');
    }
    drawList();
    bd.querySelectorAll('.ep-tab').forEach(function (b) { b.addEventListener('click', function () { S.tab = b.dataset.t; drawList(); }); });
    bindSettings(H, u, bd, d, box, function () {   // 存好暱稱，上面的名字馬上跟著換
      bd.querySelector('.ep-name').textContent = nameOf();
      var t = bd.querySelector('div.ep-av'); if (t) t.textContent = first();
    });
    bd.querySelector('[data-k=out]').addEventListener('click', async function () {
      if (!confirm('確定要登出銀家帳號嗎？\n登出後四站的收藏仍保存在雲端，下次登入就回來了。')) return;
      try { await H.signOut(); } catch (e) { }
      close(); toast('已登出');
    });
  }

  function townHTML(T) {
    if (!T) return '<div class="ep-empty"><p>你還沒去過樂活小鎮。用同一個帳號登入，就能在這裡看到銀幣、等級和各館紀錄。</p><a class="ep-link" href="' + TOWN + '" target="_blank" rel="noopener">前往樂活小鎮' + ICON.chev + '</a></div>';
    return '<div class="ep-town"><div class="ep-banner" style="background-image:url(&quot;' + TOWN + 'assets/bg/th/' + esc(T.bg) + '.webp&quot;)"><span><small>目前的小鎮背景</small>' + esc(BG_NAME[T.bg] || '樂活小鎮') + '</span></div>' +
      '<div class="ep-tstat"><div><b>' + fmt(T.coins) + '</b><span>銀幣</span></div><div><b>Lv ' + T.lv + '</b><span>樂活等級</span></div><div><b>' + T.brain + '<small style="font-size:.6em"> 天</small></b><span>本週動腦</span></div></div>' +
      T.play.map(function (g) { return '<div class="ep-game"><i>' + g[0] + '</i><span>' + g[1] + '</span><b>' + fmt(g[2]) + '</b><small>' + g[3] + '</small></div>'; }).join('') +
      '<a class="ep-cta" href="' + TOWN + '" target="_blank" rel="noopener">前往樂活小鎮繼續玩' + ICON.chev + '</a></div>';
  }

  function settingsHTML(prof) {
    var big = prof.fontScale === 'large';
    return '<details class="ep-sec"><summary><span class="ic">' + ICON.gear + '</span><span>個人設定<small style="display:block;font-size:.78em;font-weight:600;color:#78716C">暱稱、家鄉縣市、字的大小（四站共用）</small></span><span class="go">' + ICON.chev + '</span></summary><div class="ep-form">' +
      '<div class="ep-f"><label for="ep-nick">顯示暱稱</label><input id="ep-nick" maxlength="8" placeholder="例如：王伯伯、阿美姐" value="' + esc(prof.customNickname || '') + '"><small>最多 8 個字，不會改到 LINE 或 Google 的原本名字</small></div>' +
      '<div class="ep-f"><label for="ep-city">家鄉縣市</label><select id="ep-city"><option value="">' + (prof.homeCity ? '不設定家鄉' : '請選擇') + '</option>' + CITIES.map(function (c) { return '<option value="' + c[0] + '"' + (prof.homeCity === c[0] ? ' selected' : '') + '>' + c[1] + '</option>'; }).join('') + '</select>' +
      '<small>' + (prof.homeGift ? '🏠 已領家鄉背景：' + esc(CITY_NAME[prof.homeGift] || '') + '（家鄉背景只送一次）' : '🎁 第一次選家鄉，樂活小鎮送你那個縣市的小鎮背景（永久）；長照地圖也會先打開這個縣市') + '</small></div>' +
      '<div class="ep-f"><label>字的大小</label><div class="ep-seg"><button data-fs="normal" class="' + (big ? '' : 'on') + '">標準</button><button data-fs="large" class="' + (big ? 'on' : '') + '">放大</button></div><small>四站登入後都會照這個設定</small></div>' +
      '<button class="ep-btn" data-k="save">儲存設定</button></div></details>';
  }
  function bindSettings(H, u, bd, d, box, saved) {
    var fs = (d.profile && d.profile.fontScale) || 'normal';
    bd.querySelectorAll('[data-fs]').forEach(function (b) {
      b.addEventListener('click', function () {
        fs = b.dataset.fs; bd.querySelectorAll('[data-fs]').forEach(function (x) { x.classList.toggle('on', x === b); });
        box.classList.toggle('big', fs === 'large');
      });
    });
    bd.querySelector('[data-k=save]').addEventListener('click', async function () {
      var nick = bd.querySelector('#ep-nick').value.trim().slice(0, 8), city = bd.querySelector('#ep-city').value;
      var prof = d.profile || {}, patch = { fontScale: fs, updatedAt: new Date().toISOString() };
      if (nick !== (prof.customNickname || '')) patch.customNickname = nick;   // 沒改就不寫，避免讀取失敗時把原本的暱稱蓋成空白
      if (city || prof.homeCity) patch.homeCity = city;   // 選「不設定家鄉」就清空
      var firstHome = city && !prof.homeGift;
      try {
        await H.set('users/' + u.uid, { profile: patch });
        d.profile = Object.assign({}, prof, patch); saved();
        try { localStorage.setItem('ep_fs', fs); } catch (e) { }
        applyBig(H, fs === 'large');
        if (city && city !== prof.homeCity && H.applyHome) { try { H.applyHome(city, CITY_NAME[city]); } catch (e) { } }
        toast(firstHome ? '已儲存！下次進樂活小鎮，就會收到「' + CITY_NAME[city] + '」背景' : '設定已儲存，四站都會套用');
      } catch (e) { toast(S.off && S.off.why ? '你的帳號目前不能修改設定' : '儲存沒有成功，請稍後再試'); }
    });
  }

  // 跨站停用（管理員在後台設定，存在 ctrl/<UID>）：停用者仍可瀏覽，但不能同步收藏、改設定、寫評價；資料庫規則也會擋
  async function siteOff(H, u, fresh) {
    if (!fresh && S.off && S.off.uid === u.uid) return S.off.why;
    var why = '';
    try { var c = await H.get('ctrl/' + u.uid); if (c && c.siteBan) why = c.siteWhy || '違反使用規範'; } catch (e) { return ''; }
    S.off = { uid: u.uid, why: why }; return why;
  }
  function offHTML(why) {
    return '<div class="ep-off" role="alert"><b>你的帳號目前不能同步收藏、改設定或寫評價</b><p>原因：' + esc(why) + '</p><p>新聞、機構和課程還是可以正常瀏覽，以前的收藏也都還在。</p><p>有疑問請寫信到 <a href="mailto:' + MAIL + '">' + MAIL + '</a></p></div>';
  }
  function showOff(why, uid) {
    var k = 'ep_off_seen_' + uid; try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) { }
    css();
    var o = document.createElement('div'); o.className = 'ep-offwrap'; o.innerHTML = '<div class="ep-offbox">' + offHTML(why) + '<button type="button">知道了</button></div>';
    o.querySelector('button').addEventListener('click', function () { o.remove(); }); document.body.appendChild(o); o.querySelector('button').focus();
  }

  // 登入後套用四站共用設定（字的大小、家鄉縣市）：只在雲端設定和這台裝置上次套用的不同時才改，避免蓋掉你在這一站自己按的大字
  async function boot(H) {
    var u = H.user && H.user(); if (!u) return null;
    var d = null;
    try { d = (H.cached && H.cached()) || await H.get('users/' + u.uid); } catch (e) { }
    if (H.site !== 'town') siteOff(H, u).then(function (why) { if (why) showOff(why, u.uid); });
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
