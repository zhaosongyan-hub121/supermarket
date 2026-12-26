/* ============================================================
 * LX-Tracker · 邻里优选站长统计模块（前端模拟版）
 * ----------------------------------------------------------------
 * 【数据来源说明（务必阅读）】
 * 本项目为纯静态虚拟网站、不部署后端与数据库，浏览器出于安全限制
 * 无法直接获取访客真实 IP 与归属地。因此本模块的“IP / 归属地 /
 * 运营商 / 来源渠道 / 访问日志”为【本地模拟数据】，用于演示站长
 * 数据分析看板；PV、UV、点击、停留、设备类型等在本机访问时会真实
 * 记录并累加（存于 localStorage）。
 *
 * 【上线后接入真实站长工具】
 * 推荐国内免费工具：百度统计 https://tongji.baidu.com 或 51LA https://www.51.la
 * 1) 注册并添加网站，填入免费域名（如 GitHub Pages 地址）；
 * 2) 拿到统计代码中的站点 ID（百度 hm.js?xxxx，51LA 一段 script）；
 * 3) 在本文件下方 LX_TRACKER_CONFIG 填入 baiduId / laId，页面会自动加载；
 * 4) 真实 IP、地域、来源、热力图、实时访客以官方后台为准。
 * ============================================================ */
(function () {
  "use strict";

  /* ===== 真实站长工具接入配置：填入 ID 即自动启用，留空则使用内置模拟 ===== */
  window.LX_TRACKER_CONFIG = {
    baiduId: "",   // 例如 "a1b2c3d4e5f6..."（hm.js? 后面那段）
    laId: "",      // 51LA 站点 ID（如 "1234567"）
    siteName: "邻里优选"
  };

  const K = {
    vid: "lx_vid", visitor: "lx_visitor", pv: "lx_pv", uv: "lx_uv",
    pagePv: "lx_page_pv", clicks: "lx_clicks", btn: "lx_btn", heat: "lx_heat",
    stay: "lx_stay", daily: "lx_daily", logs: "lx_logs", mockLogs: "lx_mock_logs",
    impressions: "lx_impressions"
  };

  const store = {
    read(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  /* 确定性伪随机（让模拟基线稳定，不每次乱跳） */
  function seeded(seed) { const x = Math.sin(seed * 99.13) * 10000; return x - Math.floor(x); }
  function pickWeighted(list, weightKey) {
    const total = list.reduce((s, x) => s + x[weightKey], 0);
    let r = Math.random() * total;
    for (const x of list) { r -= x[weightKey]; if (r <= 0) return x; }
    return list[0];
  }
  function pad(n) { return String(n).padStart(2, "0"); }
  function fmtTime(ts) {
    const d = new Date(ts);
    return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }
  function todayKey() { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }

  /* 设备识别（真实读取 UA） */
  function parseDevice() {
    const ua = navigator.userAgent;
    let device = "PC", os = "Windows", browser = "Chrome";
    if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) device = /iPad/i.test(ua) ? "平板" : "手机";
    if (/Windows NT 10/.test(ua)) os = "Windows 10/11";
    else if (/Windows NT/.test(ua)) os = "Windows";
    else if (/Mac OS X/.test(ua)) os = "macOS";
    else if (/Android/.test(ua)) os = "Android";
    else if (/iPhone|iPad|iPod/.test(ua)) os = "iOS";
    if (/Edg\//.test(ua)) browser = "Edge";
    else if (/Firefox/.test(ua)) browser = "Firefox";
    else if (/Chrome/.test(ua)) browser = "Chrome";
    else if (/Safari/.test(ua)) browser = "Safari";
    return { device, os, browser };
  }

  /* 来源识别：优先 referrer，否则按渠道权重模拟 */
  function detectSource() {
    const ref = document.referrer;
    if (ref) {
      const host = (() => { try { return new URL(ref).hostname; } catch (e) { return ""; } })();
      if (/weixin|qq\.com|wechat/.test(host)) return "微信社群";
      if (/baidu|google|bing|sogou|so\.com/.test(host)) return "搜索引擎";
      if (/weibo|xiaohongshu|douyin|zhihu/.test(host)) return "朋友圈分享";
      if (host && !location.host.includes(host)) return "外部链接";
    }
    return pickWeighted(window.SOURCES || [{ name: "直接访问", share: 1 }], "share").name;
  }

  function ensureVisitor() {
    let v = store.read(K.visitor, null);
    if (v) return v;
    const region = pickWeighted(window.IP_REGIONS || [{ city: "辽宁·沈阳", isp: "中国联通", ip: "113.226.*.*", weight: 1 }], "weight");
    v = {
      vid: "V" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      ip: region.ip.replace("*", Math.floor(1 + Math.random() * 254)).replace("*", Math.floor(1 + Math.random() * 254)),
      region: region.city, isp: region.isp,
      source: detectSource(),
      device: parseDevice().device,
      first: Date.now()
    };
    store.write(K.visitor, v);
    store.write(K.uv, store.read(K.uv, 0) + 1);
    return v;
  }

  /* 生成稳定的模拟历史访问日志（首次访问时） */
  function ensureMockLogs() {
    let logs = store.read(K.mockLogs, null);
    if (logs) return logs;
    const pages = [
      { p: "index.html", t: "首页" }, { p: "category.html", t: "全部商品" },
      { p: "detail.html", t: "商品详情" }, { p: "cart.html", t: "购物车" },
      { p: "stats.html", t: "站长统计" }, { p: "features.html", t: "功能一览" }
    ];
    logs = [];
    const now = Date.now();
    for (let i = 0; i < 26; i++) {
      const r = pickWeighted(window.IP_REGIONS, "weight");
      const pg = pages[Math.floor(seeded(i + 1) * pages.length)];
      const src = pickWeighted(window.SOURCES, "share").name;
      const dev = seeded(i + 40) > 0.32 ? "手机" : "PC";
      logs.push({
        time: now - (i * 1000 * 60 * (3 + Math.floor(seeded(i + 7) * 26))),
        ip: r.ip.replace("*", Math.floor(1 + seeded(i + 3) * 254)).replace("*", Math.floor(1 + seeded(i + 5) * 254)),
        region: r.city, isp: r.isp, source: src, device: dev,
        page: pg.p, title: pg.t, stay: 8 + Math.floor(seeded(i + 9) * 220), mock: true
      });
    }
    logs.sort((a, b) => b.time - a.time);
    store.write(K.mockLogs, logs);
    return logs;
  }

  let enterTs = Date.now(), currentPage = "";

  function pageView(page, title) {
    currentPage = page;
    ensureVisitor(); ensureMockLogs();
    store.write(K.pv, store.read(K.pv, 0) + 1);
    const pp = store.read(K.pagePv, {});
    pp[page] = (pp[page] || 0) + 1;
    store.write(K.pagePv, pp);

    /* 每日趋势 */
    const daily = store.read(K.daily, {});
    const dk = todayKey();
    daily[dk] = daily[dk] || { pv: 0, uv: 0, clicks: 0 };
    daily[dk].pv += 1;
    store.write(K.daily, daily);

    /* 实时日志（本机真实访问） */
    const v = store.read(K.visitor, {});
    const logs = store.read(K.logs, []);
    logs.unshift({
      time: Date.now(), ip: v.ip, region: v.region, isp: v.isp, source: v.source,
      device: v.device, page, title: title || page, stay: 0, mock: false
    });
    store.write(K.logs, logs.slice(0, 50));
    enterTs = Date.now();
  }

  function recordStay() {
    const sec = Math.round((Date.now() - enterTs) / 1000);
    if (sec < 1 || !currentPage) return;
    const stay = store.read(K.stay, {});
    stay[currentPage] = (stay[currentPage] || 0) + sec;
    store.write(K.stay, stay);
    /* 回填最近一条日志停留 */
    const logs = store.read(K.logs, []);
    if (logs[0] && !logs[0].mock) { logs[0].stay = sec; store.write(K.logs, logs); }
  }

  function productClick(id) {
    const c = store.read(K.clicks, {});
    c[id] = (c[id] || 0) + 1;
    store.write(K.clicks, c);
    const daily = store.read(K.daily, {}); const dk = todayKey();
    daily[dk] = daily[dk] || { pv: 0, uv: 0, clicks: 0 };
    daily[dk].clicks += 1; store.write(K.daily, daily);
  }
  function btnClick(key) {
    const b = store.read(K.btn, {});
    b[key] = (b[key] || 0) + 1;
    store.write(K.btn, b);
    const h = store.read(K.heat, {});
    h[key] = (h[key] || 0) + 1;
    store.write(K.heat, h);
  }
  function productImpression(id) {
    const im = store.read(K.impressions, {});
    im[id] = (im[id] || 0) + 1;
    store.write(K.impressions, im);
  }

  /* 全局点击委托：data-track="名称" 记录点击热区 */
  document.addEventListener("click", function (e) {
    const el = e.target.closest("[data-track]");
    if (el) btnClick(el.getAttribute("data-track"));
  }, true);

  document.addEventListener("visibilitychange", function () { if (document.hidden) recordStay(); });
  window.addEventListener("pagehide", recordStay);
  window.addEventListener("beforeunload", recordStay);

  /* ===== 聚合看板数据 ===== */
  function getDashboard() {
    const visitor = ensureVisitor();
    const mockLogs = ensureMockLogs();
    const realLogs = store.read(K.logs, []);
    const logs = [...realLogs, ...mockLogs].sort((a, b) => b.time - a.time).slice(0, 20);

    const localPv = store.read(K.pv, 0), localUv = store.read(K.uv, 0);
    /* 模拟历史基数，让看板在演示时具备合理量级 */
    const basePv = 4023, baseUv = 1286;
    const pv = basePv + localPv, uv = baseUv + localUv;

    const clicksLocal = Object.values(store.read(K.clicks, {})).reduce((a, b) => a + b, 0);
    const impressionsLocal = Object.values(store.read(K.impressions, {})).reduce((a, b) => a + b, 0);
    /* 模拟商品点击/曝光基线（演示量级），本机真实行为累加 */
    const clicks = 1286 + clicksLocal;
    const impressions = 11860 + impressionsLocal;
    const ctr = impressions ? (clicks / impressions * 100) : 0;

    /* 近 7 日趋势：模拟基线 + 本机今日增量 */
    const seed = [31, 42, 28, 39, 45, 36, 48];
    const week = seed.map((uv0, i) => {
      const d = new Date(); d.setDate(d.getDate() - (6 - i));
      const key = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      const local = store.read(K.daily, {})[key] || {};
      return {
        day: `${d.getMonth() + 1}/${d.getDate()}`,
        uv: uv0 + (local.uv || 0),
        pv: Math.round(uv0 * (1.9 + (i % 3) * 0.2)) + (local.pv || 0),
        clicks: Math.round(uv0 * (0.32 + (i % 2) * 0.06)) + (local.clicks || 0)
      };
    });

    /* 地域分布：权重 + 当前访客 */
    const regionMap = {};
    window.IP_REGIONS.forEach(r => { regionMap[r.city] = r.weight; });
    regionMap[visitor.region] = (regionMap[visitor.region] || 0) + 2;
    const regionTotal = Object.values(regionMap).reduce((a, b) => a + b, 0);
    const regions = Object.entries(regionMap).map(([city, w]) => ({ city, pct: +(w / regionTotal * 100).toFixed(1) }))
      .sort((a, b) => b.pct - a.pct).slice(0, 8);

    /* 来源渠道 */
    const srcMap = {};
    window.SOURCES.forEach(s => { srcMap[s.name] = Math.round(s.share * 100); });
    srcMap[visitor.source] = (srcMap[visitor.source] || 0) + 3;
    const srcTotal = Object.values(srcMap).reduce((a, b) => a + b, 0);
    const sources = Object.entries(srcMap).map(([name, v]) => ({ name, pct: +(v / srcTotal * 100).toFixed(1) }))
      .sort((a, b) => b.pct - a.pct);

    /* 设备分布（模拟基线 + 本机真实设备） */
    const dev = parseDevice();
    const devices = [
      { name: "手机端", pct: 66 + (dev.device === "手机" ? 2 : 0) },
      { name: "电脑端", pct: 34 - (dev.device === "手机" ? 2 : 0) }
    ];

    /* 热门商品点击：模拟基线（按销量）+ 本机真实点击 */
    const clickMap = store.read(K.clicks, {});
    const hotProducts = (window.PRODUCTS || []).map(p => {
      const base = Math.round(p.sales * 0.42 + seeded(p.id) * 18);
      return { id: p.id, name: p.name, emoji: p.emoji, img: p.img, clicks: base + (clickMap[p.id] || 0) };
    }).sort((a, b) => b.clicks - a.clicks).slice(0, 6);

    /* 点击热区：模拟基线 + 本机真实点击（埋点 key 归一化） */
    const heatMap = store.read(K.heat, {});
    const heatBase = [
      { name: "首页轮播 Banner", value: 128 }, { name: "加入购物车按钮", value: 342 },
      { name: "商品卡片", value: 486 }, { name: "分类导航", value: 214 },
      { name: "搜索框", value: 176 }, { name: "提交订单", value: 96 }
    ];
    const heatAgg = {};
    heatBase.forEach(h => { heatAgg[h.name] = h.value; });
    const heatAlias = { "加入购物车": "加入购物车按钮", "立即结算": "提交订单" };
    Object.entries(heatMap).forEach(([k, v]) => {
      const name = heatAlias[k] || k;
      heatAgg[name] = (heatAgg[name] || 0) + v;
    });
    const heat = Object.entries(heatAgg).map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    /* 页面 PV 排行：模拟基线 + 本机真实浏览 */
    const pagePv = store.read(K.pagePv, {});
    const pageName = { "index.html": "首页", "category.html": "商品列表", "detail.html": "商品详情", "cart.html": "购物车", "checkout.html": "结算页", "orders.html": "我的订单", "favorites.html": "收藏", "login.html": "登录", "register.html": "注册", "about.html": "关于我们", "contact.html": "联系我们", "stats.html": "站长统计", "features.html": "功能一览" };
    const pageBase = [["首页", 1268], ["商品列表", 842], ["商品详情", 736], ["站长统计", 318], ["购物车", 264], ["结算页", 152]];
    const pageMap = {};
    pageBase.forEach(([n, v]) => { pageMap[n] = v; });
    Object.entries(pagePv).forEach(([p, v]) => { const n = pageName[p] || p; pageMap[n] = (pageMap[n] || 0) + v; });
    const pages = Object.entries(pageMap).map(([page, pv]) => ({ page, pv }))
      .sort((a, b) => b.pv - a.pv).slice(0, 8);

    const stay = store.read(K.stay, {});
    const stayKeys = Object.keys(stay);
    const avgStay = stayKeys.length
      ? Math.round(Object.values(stay).reduce((a, b) => a + b, 0) / stayKeys.length)
      : 126; // 无本机停留记录时展示模拟均值

    return {
      pv, uv, ipCount: Math.round(uv * 0.92), clicks, impressions,
      ctr: ctr.toFixed(1), avgStay,
      week, regions, sources, devices, hotProducts, heat, pages, logs,
      visitor, device: dev,
      real: { localPv, localUv, localClicks: clicksLocal, localStay: stayKeys.length }
    };
  }

  /* ===== 真实站长工具自动接入 ===== */
  function loadRealTracker() {
    const cfg = window.LX_TRACKER_CONFIG || {};
    if (cfg.baiduId) {
      const s = document.createElement("script");
      s.async = true;
      s.src = "https://hm.baidu.com/hm.js?" + cfg.baiduId;
      document.head.appendChild(s);
      window._hmt = window._hmt || [];
    }
    if (cfg.laId) {
      const s = document.createElement("script");
      s.async = true;
      s.src = "https://sdk.51.la/js-sdk-pro.min.js";
      s.onload = function () { if (window.LA) LA.init({ id: cfg.laId, ck: cfg.laId }); };
      document.head.appendChild(s);
    }
  }

  window.LXTracker = { pageView, productClick, btnClick, productImpression, getDashboard, parseDevice, loadRealTracker, fmtTime };
})();
