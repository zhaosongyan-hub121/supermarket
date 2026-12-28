/* ============================================================
 * LX-Tracker · 邻里优选站长统计模块（真实数据版）
 * ----------------------------------------------------------------
 * 【数据来源说明（务必阅读）】
 * 本项目为纯静态虚拟网站、不部署后端与数据库。本模块不包含任何
 * 模拟/编造的统计数字：
 *   1) PV、UV、商品点击、按钮/热区点击、商品曝光、停留时长、设备、
 *      来源（referrer / UTM）、页面浏览、访问日志——均在访客真实
 *      访问时记录于本机浏览器 localStorage；
 *   2) 当前访客的公网 IP、归属地、运营商——通过免费、无需密钥的
 *      公共 IP 查询接口（ipapi.co，备用 ipwho.is）由浏览器实时查询，
 *      仅查询“当前访客”，不经过本网站服务器，也不写入数据库；
 *   3) 纯前端无法获得“其他访客”的 IP、跨访客地域分布、全网来源
 *      占比、历史趋势与点击热力图；这些维度在没有真实样本时显示
 *      空状态。如需完整的全网站长分析，请接入百度统计或 51LA。
 *
 * 【接入真实站长工具】
 * 百度统计 https://tongji.baidu.com ；51LA https://www.51.la
 * 在下方 LX_TRACKER_CONFIG 填入 baiduId / laId，页面自动加载。
 * ============================================================ */
(function () {
  "use strict";

  /* ===== 真实站长工具接入配置：填入 ID 即自动启用 ===== */
  window.LX_TRACKER_CONFIG = {
    baiduId: "44dc2f91465dbeb0c11f856291cb07aa",   // 百度统计 hm.js? 后面那段站点 ID（已接入）
    laId: "",      // 51LA 站点 ID（备用，填入即启用）
    siteName: "邻里优选"
  };

  const K = {
    vid: "lx_vid", visitor: "lx_visitor", pv: "lx_pv", uv: "lx_uv",
    pagePv: "lx_page_pv", clicks: "lx_clicks", btn: "lx_btn", heat: "lx_heat",
    stay: "lx_stay", daily: "lx_daily", logs: "lx_logs",
    impressions: "lx_impressions", ipInfo: "lx_ip_info", ipHistory: "lx_ip_history"
  };

  const store = {
    read(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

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

  /* 真实来源识别：优先推广链接 UTM，其次 document.referrer，无来源为直接访问 */
  function detectSource() {
    try {
      const sp = new URLSearchParams(location.search);
      const utm = sp.get("utm_source");
      if (utm) return "推广·" + utm;
      const ref = document.referrer;
      if (!ref) return "直接访问";
      const host = new URL(ref).hostname;
      if (/weixin|qq\.com|wechat/i.test(host)) return "微信";
      if (/baidu|google|bing|sogou|so\.com|sm\.cn/i.test(host)) return "搜索引擎";
      if (/weibo|xiaohongshu|douyin|zhihu|bilibili/i.test(host)) return "社交分享";
      if (/taobao|tmall|jd\.com|pinduoduo|yangkeduo/i.test(host)) return "电商平台";
      if (host && !location.host.includes(host)) return "外部链接";
      return "直接访问";
    } catch (e) { return "直接访问"; }
  }

  function ensureVisitor() {
    let v = store.read(K.visitor, null);
    if (v) return v;
    v = {
      vid: "V" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      ip: "", region: "查询中…", isp: "",
      source: detectSource(),
      device: parseDevice().device,
      first: Date.now()
    };
    store.write(K.visitor, v);
    store.write(K.uv, store.read(K.uv, 0) + 1);
    return v;
  }

  /* ===== 真实公网 IP / 归属地查询（免费、无密钥、HTTPS、CORS） ===== */
  /* 常见运营商英文名称转中文 */
  function cnIsp(s) {
    if (!s) return "";
    if (/mobile|cmcc/i.test(s)) return "中国移动";
    if (/unicom|netcom/i.test(s)) return "中国联通";
    if (/telecom|chinanet/i.test(s)) return "中国电信";
    if (/tietong|railcom/i.test(s)) return "中国铁通";
    if (/alibaba|aliyun/i.test(s)) return "阿里云";
    if (/tencent/i.test(s)) return "腾讯云";
    if (/huawei/i.test(s)) return "华为云";
    return s;
  }

  /* 英文省级行政区转中文（ip.sb 备用接口） */
  function cnProvince(name) {
    if (!name) return "";
    const map = {
      "Liaoning": "辽宁省", "Jilin": "吉林省", "Heilongjiang": "黑龙江省", "Hebei": "河北省",
      "Shanxi": "山西省", "Shaanxi": "陕西省", "Shandong": "山东省", "Henan": "河南省",
      "Jiangsu": "江苏省", "Zhejiang": "浙江省", "Anhui": "安徽省", "Fujian": "福建省",
      "Jiangxi": "江西省", "Hubei": "湖北省", "Hunan": "湖南省", "Guangdong": "广东省",
      "Hainan": "海南省", "Sichuan": "四川省", "Guizhou": "贵州省", "Yunnan": "云南省",
      "Gansu": "甘肃省", "Qinghai": "青海省", "Taiwan": "台湾省", "Yunnan ": "云南省",
      "Inner Mongolia": "内蒙古自治区", "Guangxi": "广西壮族自治区", "Tibet": "西藏自治区",
      "Ningxia": "宁夏回族自治区", "Xinjiang": "新疆维吾尔自治区",
      "Beijing": "北京市", "Shanghai": "上海市", "Tianjin": "天津市", "Chongqing": "重庆市",
      "Hong Kong": "香港特别行政区", "Macau": "澳门特别行政区"
    };
    return map[name] || name;
  }

  function normalizeIp(json, provider) {
    if (provider === "ipip") {
      if (!json || json.ret !== "ok" || !json.data || !json.data.ip) return null;
      const loc = json.data.location || [];
      const region = loc.filter((x, i) => i < 4 && x).join(" ");
      let isp = loc[4] || "";
      if (/移动/.test(isp)) isp = "中国移动";
      else if (/联通/.test(isp)) isp = "中国联通";
      else if (/电信/.test(isp)) isp = "中国电信";
      else if (/铁通/.test(isp)) isp = "中国铁通";
      return { ip: json.data.ip, region, isp, provider };
    }
    if (provider === "ipsb") {
      if (!json || !json.ip) return null;
      const region = [json.country === "China" ? "中国" : json.country, cnProvince(json.region), json.city].filter(Boolean).join(" ");
      return { ip: json.ip, region, isp: cnIsp(json.isp || json.organization || ""), provider };
    }
    if (provider === "ipapi") {
      if (!json || !json.ip) return null;
      const region = [json.country_name, json.region, json.city].filter(Boolean).join(" ");
      return { ip: json.ip, region, isp: cnIsp(json.org || ""), provider };
    }
    if (provider === "pconline") {
      if (!json || !json.ip) return null;
      const region = [json.pro, json.city].filter(Boolean).join("");
      let isp = "";
      const addr = json.addr || "";
      if (/移动|移通|CMCC|Mobile/i.test(addr)) isp = "中国移动";
      else if (/联通|Unicom/i.test(addr)) isp = "中国联通";
      else if (/电信|Telecom/i.test(addr)) isp = "中国电信";
      else if (/铁通/i.test(addr)) isp = "中国铁通";
      return { ip: json.ip, region: region || addr, isp, provider };
    }
    // ipwho.is
    if (!json || json.success === false || !json.ip) return null;
    const region = [json.country, json.region, json.city].filter(Boolean).join(" ");
    const isp = cnIsp((json.connection && (json.connection.isp || json.connection.org)) || "");
    return { ip: json.ip, region, isp, provider };
  }

  /* 太平洋网络 IP 库（国内稳定，JSONP 绕过跨域，GBK 编码） */
  function jsonpPconline() {
    return new Promise((resolve) => {
      const cb = "__lxIpCb_" + Date.now();
      const timer = setTimeout(() => { cleanup(); resolve(null); }, 8000);
      function cleanup() { clearTimeout(timer); try { delete window[cb]; } catch (e) { window[cb] = undefined; } if (script.parentNode) script.parentNode.removeChild(script); }
      window[cb] = (data) => { cleanup(); resolve(data); };
      const script = document.createElement("script");
      script.charset = "GBK";
      script.src = "https://whois.pconline.com.cn/ipJson.jsp?json=true&callback=" + cb;
      script.onerror = () => { cleanup(); resolve(null); };
      document.head.appendChild(script);
    });
  }

  async function locateIp(force) {
    const cached = store.read(K.ipInfo, null);
    if (!force && cached && cached.status === "ok" && cached.ts && Date.now() - cached.ts < 24 * 3600 * 1000) {
      applyIp(cached);
      return cached;
    }
    let info = null;

    /* 依次尝试：ipip（中文/国内）→ ipwho（中文）→ ip.sb（CORS）→ ipapi（海外） */
    const fetchProviders = [
      { url: "https://myip.ipip.net/json", provider: "ipip" },
      { url: "https://ipwho.is/?lang=zh-CN", provider: "ipwho" },
      { url: "https://api.ip.sb/geoip", provider: "ipsb" },
      { url: "https://ipapi.co/json/", provider: "ipapi" }
    ];
    for (const ep of fetchProviders) {
      if (info) break;
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 7000);
        const res = await fetch(ep.url, { signal: ctrl.signal });
        clearTimeout(timer);
        if (res.ok) info = normalizeIp(await res.json(), ep.provider);
      } catch (e) { /* 尝试下一个接口 */ }
    }

    /* 最后兜底：太平洋网络 JSONP（国内，不受 CORS 限制） */
    if (!info) {
      const data = await jsonpPconline();
      info = normalizeIp(data, "pconline");
    }

    if (info) {
      info.status = "ok"; info.ts = Date.now();
      store.write(K.ipInfo, info);
      const hist = store.read(K.ipHistory, []);
      if (!hist.includes(info.ip)) { hist.push(info.ip); store.write(K.ipHistory, hist); }
      applyIp(info);
      return info;
    }
    const fail = { ip: "", region: "未获取（网络受限）", isp: "", status: "fail", ts: Date.now() };
    store.write(K.ipInfo, fail);
    applyIp(fail);
    return fail;
  }

  function applyIp(info) {
    const v = store.read(K.visitor, null);
    if (v) {
      v.ip = info.ip; v.region = info.region; v.isp = info.isp;
      store.write(K.visitor, v);
    }
    /* 回填尚未拿到 IP 的本机日志 */
    const logs = store.read(K.logs, []);
    let changed = false;
    logs.forEach(l => {
      if (!l.ip) { l.ip = info.ip; l.region = info.region; l.isp = info.isp; changed = true; }
    });
    if (changed) store.write(K.logs, logs);
    /* 停留在统计页时异步刷新看板 */
    if (/stats\.html/.test(location.pathname) && typeof window.LXRender === "function") {
      try { window.LXRender(true); } catch (e) {}
    }
  }

  let enterTs = Date.now(), currentPage = "";

  function pageView(page, title) {
    currentPage = page;
    const v = ensureVisitor();
    locateIp(); // 异步真实定位，不阻塞页面
    store.write(K.pv, store.read(K.pv, 0) + 1);
    const pp = store.read(K.pagePv, {});
    pp[page] = (pp[page] || 0) + 1;
    store.write(K.pagePv, pp);

    /* 每日趋势：PV、UV（同一访客当天只计一次）、点击 */
    const daily = store.read(K.daily, {});
    const dk = todayKey();
    daily[dk] = daily[dk] || { pv: 0, uv: 0, clicks: 0, vids: [] };
    if (!Array.isArray(daily[dk].vids)) daily[dk].vids = [];
    daily[dk].pv += 1;
    if (!daily[dk].vids.includes(v.vid)) { daily[dk].vids.push(v.vid); daily[dk].uv += 1; }
    store.write(K.daily, daily);

    /* 实时日志（仅本机真实访问） */
    const logs = store.read(K.logs, []);
    logs.unshift({
      time: Date.now(), ip: v.ip, region: v.region, isp: v.isp, source: v.source,
      device: v.device, page, title: title || page, stay: 0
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
    const logs = store.read(K.logs, []);
    if (logs[0]) { logs[0].stay = sec; store.write(K.logs, logs); }
  }

  function productClick(id) {
    const c = store.read(K.clicks, {});
    c[id] = (c[id] || 0) + 1;
    store.write(K.clicks, c);
    const daily = store.read(K.daily, {}); const dk = todayKey();
    daily[dk] = daily[dk] || { pv: 0, uv: 0, clicks: 0, vids: [] };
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

  /* 把 [{name,value}] 聚合为占比数组 */
  function toShare(map, nameKey) {
    const entries = Object.entries(map).map(([name, value]) => ({ name, value }));
    const total = entries.reduce((s, x) => s + x.value, 0);
    return entries
      .map(x => ({ name: x.name, value: x.value, pct: total ? +(x.value / total * 100).toFixed(1) : 0 }))
      .sort((a, b) => b.value - a.value);
  }

  /* ===== 聚合看板数据（全部来自真实记录） ===== */
  function getDashboard() {
    const visitor = ensureVisitor();
    const ipInfo = store.read(K.ipInfo, null) || { status: "loading", ip: "", region: "查询中…", isp: "" };
    const logs = store.read(K.logs, []);

    const pv = store.read(K.pv, 0);
    const uv = store.read(K.uv, 0);
    const ipHistory = store.read(K.ipHistory, []);
    const ipCount = ipHistory.length || (ipInfo.status === "ok" ? 1 : 0);

    const clicksMap = store.read(K.clicks, {});
    const impressionsMap = store.read(K.impressions, {});
    const clicks = Object.values(clicksMap).reduce((a, b) => a + b, 0);
    const impressions = Object.values(impressionsMap).reduce((a, b) => a + b, 0);
    const ctr = impressions ? +(clicks / impressions * 100).toFixed(1) : 0;

    /* 近 7 日趋势：仅本机真实每日记录，无记录的日期为 0 */
    const week = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      const local = store.read(K.daily, {})[key] || { pv: 0, uv: 0, clicks: 0 };
      week.push({ day: `${d.getMonth() + 1}/${d.getDate()}`, uv: local.uv || 0, pv: local.pv || 0, clicks: local.clicks || 0 });
    }

    /* 地域 / 来源 / 设备：基于本机真实访问日志聚合 */
    const regionMap = {}, sourceMap = {}, deviceMap = {};
    logs.forEach(l => {
      if (l.region && !/查询中|未获取/.test(l.region)) regionMap[l.region] = (regionMap[l.region] || 0) + 1;
      if (l.source) sourceMap[l.source] = (sourceMap[l.source] || 0) + 1;
      if (l.device) deviceMap[l.device] = (deviceMap[l.device] || 0) + 1;
    });
    const regions = toShare(regionMap);
    const sources = toShare(sourceMap);
    const devices = toShare(deviceMap);

    /* 热门商品点击：本机真实点击 */
    const hotProducts = (window.PRODUCTS || [])
      .map(p => ({ id: p.id, name: p.name, img: p.img, clicks: clicksMap[p.id] || 0 }))
      .filter(p => p.clicks > 0)
      .sort((a, b) => b.clicks - a.clicks)
      .slice(0, 6);

    /* 点击热区：本机真实点击（埋点 key 归一化） */
    const heatAlias = { "加入购物车": "加入购物车按钮", "立即结算": "提交订单" };
    const heatAgg = {};
    Object.entries(store.read(K.heat, {})).forEach(([k, v]) => {
      const name = heatAlias[k] || k;
      heatAgg[name] = (heatAgg[name] || 0) + v;
    });
    const heat = toShare(heatAgg);

    /* 页面 PV 排行：本机真实浏览 */
    const pageName = { "index.html": "首页", "category.html": "商品列表", "detail.html": "商品详情", "cart.html": "购物车", "checkout.html": "结算页", "orders.html": "我的订单", "favorites.html": "收藏", "login.html": "登录", "register.html": "注册", "about.html": "关于我们", "contact.html": "联系我们", "stats.html": "站长统计", "features.html": "功能一览" };
    const pagePv = store.read(K.pagePv, {});
    const pages = Object.entries(pagePv)
      .map(([p, v]) => ({ page: pageName[p] || p, pv: v }))
      .sort((a, b) => b.pv - a.pv)
      .slice(0, 8);

    /* 平均停留：总停留秒数 / 页面浏览次数 */
    const stay = store.read(K.stay, {});
    const totalStay = Object.values(stay).reduce((a, b) => a + b, 0);
    const avgStay = pv ? Math.round(totalStay / pv) : 0;

    return {
      pv, uv, ipCount, clicks, impressions, ctr, avgStay,
      week, regions, sources, devices, hotProducts, heat, pages, logs,
      visitor, ipInfo, device: parseDevice(),
      sampleSize: logs.length,
      real: { localPv: pv, localUv: uv, localClicks: clicks, totalStay }
    };
  }

  /* ===== 真实站长工具自动接入 ===== */
  function loadRealTracker() {
    const cfg = window.LX_TRACKER_CONFIG || {};
    if (cfg.baiduId && !window.__LX_BAIDU_LOADED__) {
      window.__LX_BAIDU_LOADED__ = true;
      window._hmt = window._hmt || [];
      const s = document.createElement("script");
      s.async = true;
      s.src = "https://hm.baidu.com/hm.js?" + cfg.baiduId;
      document.head.appendChild(s);
    }
    if (cfg.laId && !window.__LX_51LA_LOADED__) {
      window.__LX_51LA_LOADED__ = true;
      const s = document.createElement("script");
      s.async = true;
      s.src = "https://sdk.51.la/js-sdk-pro.min.js";
      s.onload = function () { if (window.LA) LA.init({ id: cfg.laId, ck: cfg.laId }); };
      document.head.appendChild(s);
    }
  }

  window.LXTracker = { pageView, productClick, btnClick, productImpression, getDashboard, parseDevice, locateIp, loadRealTracker, fmtTime };
})();
