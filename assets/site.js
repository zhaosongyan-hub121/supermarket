/* ============================================================
 * 邻里优选 · 站点交互主脚本（多页面共用，原生 JS）
 * 页面通过 <div id="root" data-page="xxx"> 声明当前视图
 * ============================================================ */
(function () {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = n => Number(n).toFixed(2);
  const qs = new URLSearchParams(location.search);
  const PAGE = $("#root") ? $("#root").dataset.page : "home";
  const PAGE_TITLE = { home: "首页", category: "全部商品", detail: "商品详情", cart: "购物车", checkout: "确认订单", orders: "我的订单", favorites: "我的收藏", login: "登录", register: "注册", about: "关于我们", contact: "联系我们", stats: "站长统计", features: "功能一览" };

  /* ---------------- Toast / Modal ---------------- */
  let toastTimer;
  function toast(msg) {
    let t = $("#toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
  }
  function confirmModal(title, text) {
    return new Promise(resolve => {
      const mask = document.createElement("div");
      mask.className = "modal-mask show";
      mask.innerHTML = `<div class="modal"><h3>${esc(title)}</h3><p>${esc(text)}</p>
        <div class="ops"><button class="btn line" data-act="cancel">取消</button><button class="btn red" data-act="ok">确定</button></div></div>`;
      document.body.appendChild(mask);
      mask.addEventListener("click", e => {
        if (e.target === mask || e.target.dataset.act === "cancel") { mask.remove(); resolve(false); }
        if (e.target.dataset.act === "ok") { mask.remove(); resolve(true); }
      });
    });
  }

  /* ---------------- 数据辅助 ---------------- */
  const byId = id => PRODUCTS.find(p => p.id === Number(id));
  function stars(r) { const full = Math.round(r); return "★".repeat(full) + "☆".repeat(5 - full); }
  function imgHTML(p, cls = "") {
    return `<div class="${cls || "goods-thumb"}">
      <img src="${p.img}" alt="${esc(p.name)}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='grid'">
      <div class="fallback" style="display:none">${p.emoji}</div></div>`;
  }
  function goodsCard(p) {
    const fav = Store.isFav(p.id);
    return `<div class="goods-card" data-id="${p.id}">
      <div class="goods-thumb">
        <a href="detail.html?id=${p.id}"><img src="${p.img}" alt="${esc(p.name)}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='grid'"></a>
        <div class="fallback" style="display:none">${p.emoji}</div>
        ${p.oldPrice > p.price ? `<span class="goods-badge">省¥${money(p.oldPrice - p.price)}</span>` : ""}
        <button class="fav-btn ${fav ? "on" : ""}" data-action="fav" data-id="${p.id}" title="收藏">${fav ? "❤" : "♡"}</button>
      </div>
      <div class="goods-body">
        <a class="goods-name" href="detail.html?id=${p.id}" data-track="商品卡片">${esc(p.name)}</a>
        <div class="goods-tags">${p.tags.map(t => `<em>${esc(t)}</em>`).join("")}</div>
        <div class="goods-meta"><span class="stars">${stars(p.rating)}</span><span>${p.rating}</span><span>已售${p.sales}</span></div>
        <div class="goods-price-row">
          <div class="goods-price"><span class="now"><small>¥</small>${money(p.price)}</span><span class="old">¥${money(p.oldPrice)}</span></div>
          <button class="add-cart" data-action="add-cart" data-id="${p.id}" title="加入购物车">＋</button>
        </div>
      </div>
    </div>`;
  }

  /* ---------------- 公共布局 ---------------- */
  function headerHTML() {
    const user = Store.getUser();
    const cats = CATEGORIES.slice(1);
    return `
    <div class="promo-bar">🎉 新人专享 <b>无门槛5元券</b>　|　满59元免配送费，最快30分钟送达　|　虚拟实践项目，不产生真实交易</div>
    <header class="header">
      <div class="header-inner">
        <a class="logo" href="index.html"><span class="logo-mark">🛒</span><span>邻里优选<small>LINLI FRESH MART</small></span></a>
        <div class="search-wrap">
          <form class="search-box" id="globalSearch">
            <input type="text" id="searchInput" placeholder="搜索：苹果、牛奶、鸡蛋、抽纸…" value="${esc(qs.get("kw") || "")}">
            <button type="submit">🔍 搜索</button>
          </form>
          <div class="hot-words">热门：${HOT_KEYWORDS.map(k => `<a href="category.html?kw=${encodeURIComponent(k)}">${k}</a>`).join("")}</div>
        </div>
        <div class="header-actions">
          <a class="h-action" href="orders.html"><span class="ico">📦</span>订单</a>
          <a class="h-action" href="favorites.html"><span class="ico">❤</span>收藏</a>
          <a class="h-action" href="cart.html" style="position:relative"><span class="ico">🛒</span>购物车<span class="cart-badge" id="cartBadge">0</span></a>
          ${user
            ? `<div class="user-menu" id="userMenuWrap">
                <a class="h-action user-trigger" href="javascript:void(0)" id="userMenuBtn" aria-haspopup="true" aria-expanded="false">
                  <span class="ico">👤</span><span class="uname">${esc(user.name)}</span><span class="caret">▾</span>
                </a>
                <div class="user-dropdown" id="userDropdown">
                  <div class="ud-head">👋 ${esc(user.name)}<small>${user.phone ? esc(user.phone.replace(/^(\d{3})\d{4}(\d{4})$/, "$1****$2")) : (user.registered ? "本地注册账号" : "本地体验账号")}</small></div>
                  <a href="login.html">👤 个人中心 / 地址</a>
                  <a href="orders.html">📦 我的订单</a>
                  <a href="favorites.html">❤ 我的收藏</a>
                  <a href="cart.html">🛒 购物车</a>
                  <button type="button" class="ud-logout" data-action="logout">🚪 退出登录</button>
                </div>
              </div>`
            : `<a class="h-action" href="login.html"><span class="ico">👤</span>登录/注册</a>`}
        </div>
      </div>
      <nav class="main-nav">
        <div class="container">
          <a href="index.html" data-nav="home">🏠 首页</a>
          <a href="category.html" data-nav="category">全部商品</a>
          ${cats.map(c => `<a href="category.html?cat=${encodeURIComponent(c)}">${c}</a>`).join("")}
          <a href="stats.html" data-nav="stats" style="margin-left:auto">📊 站长统计</a>
        </div>
      </nav>
    </header>`;
  }
  function footerHTML() {
    return `<footer class="footer"><div class="container">
      <div class="footer-grid">
        <div><h4>邻里优选 · 本地线上超市</h4>
          <p>面向社区 3 公里生活圈的生鲜日用线上超市虚拟实践项目，提供新鲜果蔬、肉禽蛋品、乳品烘焙、休闲零食、粮油调味、日用百货等一站式选购与配送到家模拟服务。</p>
          <p style="margin-top:10px">⚠️ 本站为课程综合创新实践虚拟项目，无真实运营、无真实支付、不部署数据库，所有数据均为前端模拟。</p></div>
        <div><h4>购物指南</h4><a href="category.html">全部商品</a><a href="cart.html">购物车</a><a href="checkout.html">结算下单</a><a href="orders.html">我的订单</a></div>
        <div><h4>服务支持</h4><a href="about.html">关于我们</a><a href="contact.html">联系我们</a><a href="stats.html">站长统计</a></div>
        <div><h4>联系客服（模拟）</h4><p>客服热线：400-000-0000<br>服务时间：08:00–21:00<br>配送范围：本社区及周边 3 公里<br>邮箱：service@linli-demo.test</p></div>
      </div>
      <div class="copy">© 2026 邻里优选 Linli Fresh Mart · 综合创新实践虚拟项目 · 仅用于教学演示</div>
    </div></footer>`;
  }

  function renderShell(content) {
    const root = $("#root");
    root.innerHTML = headerHTML() + `<main class="container" id="main">${content}</main>` + footerHTML();
    /* 导航高亮 */
    $$("[data-nav]").forEach(a => { if (a.dataset.nav === PAGE) a.classList.add("active"); });
    updateBadge();
    bindGlobal();
  }
  function updateBadge() { const b = $("#cartBadge"); if (b) b.textContent = Store.cartCount(); }

  /* ---------------- 全局事件（委托，只绑一次） ---------------- */
  let globalBound = false;
  function bindGlobal() {
    if (globalBound) return; globalBound = true;
    document.addEventListener("submit", e => {
      if (e.target.id === "globalSearch") {
        e.preventDefault();
        const kw = $("#searchInput").value.trim();
        location.href = "category.html" + (kw ? "?kw=" + encodeURIComponent(kw) : "");
      }
    });
    document.addEventListener("click", async e => {
      const menuWrap = $("#userMenuWrap");
      const menuBtn = e.target.closest("#userMenuBtn");
      if (menuBtn) {
        e.preventDefault();
        const open = menuWrap.classList.toggle("open");
        menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
        return;
      }
      if (menuWrap && menuWrap.classList.contains("open") && !e.target.closest("#userMenuWrap")) {
        menuWrap.classList.remove("open");
      }
      const actEl = e.target.closest("[data-action]");
      if (!actEl) return;
      const act = actEl.dataset.action, id = Number(actEl.dataset.id);
      if (act === "add-cart") {
        Store.addCart(id, 1); LXTracker.productClick(id); LXTracker.btnClick("加入购物车");
        updateBadge(); toast("已加入购物车 🛒");
      } else if (act === "fav") {
        const on = Store.toggleFav(id);
        actEl.classList.toggle("on", on); actEl.innerHTML = on ? "❤" : "♡";
        toast(on ? "已加入收藏" : "已取消收藏");
        if (PAGE === "favorites") render();
      } else if (act === "qty-plus") {
        const c = Store.getCart(); Store.setQty(id, (c[id] || 0) + 1); render();
      } else if (act === "qty-minus") {
        const c = Store.getCart(); Store.setQty(id, (c[id] || 0) - 1); render();
      } else if (act === "cart-remove") {
        if (await confirmModal("删除商品", "确定从购物车移除该商品吗？")) { Store.removeCart(id); render(); toast("已移除"); }
      } else if (act === "order-confirm") {
        Store.updateOrderStatus(actEl.dataset.no, "已完成"); render(); toast("已确认收货，感谢购买！");
      } else if (act === "order-rebuy") {
        const o = Store.getOrders().find(x => x.no === actEl.dataset.no);
        if (o) { o.items.forEach(it => Store.addCart(it.id, it.qty)); updateBadge(); toast("商品已重新加入购物车"); location.href = "cart.html"; }
      } else if (act === "logout") {
        Store.logout(); toast("已退出登录"); location.href = "index.html";
      } else if (act === "order-cancel") {
        if (await confirmModal("取消订单", "确定取消该订单吗？取消后可在“已取消”分类中查看。")) {
          Store.cancelOrder(actEl.dataset.no); toast("订单已取消"); render();
        }
      }
    });
  }

  /* ============================================================
   * 页面：首页
   * ============================================================ */
  let carouselTimer = null, skTimer = null;
  function pageHome() {
    const hot = [...PRODUCTS].sort((a, b) => b.sales - a.sales).slice(0, 4);
    const rec = [...PRODUCTS].sort((a, b) => b.rating - a.rating).slice(0, 8);
    const sk = [...PRODUCTS].filter(p => p.oldPrice > p.price).sort((a, b) => (b.oldPrice - b.price) - (a.oldPrice - a.price)).slice(0, 5);
    const hour = new Date().getHours();
    return `
    <section class="home-hero">
      <aside class="cat-side">
        ${CATEGORIES.slice(1).map(c => `<a href="category.html?cat=${encodeURIComponent(c)}"><span class="e">${CAT_EMOJI[c]}</span>${c}</a>`).join("")}
      </aside>
      <div class="carousel" id="carousel">
        <div class="slides">
          ${BANNERS.map((b, i) => `<div class="slide theme-${b.theme} ${i === 0 ? "on" : ""}">
            <div class="txt"><h2>${b.title}</h2><p>${b.sub}</p><a class="btn orange" href="${b.link}">${b.btn} →</a></div>
            <img src="${b.img}" alt="${b.title}" onerror="this.style.display='none'">
          </div>`).join("")}
        </div>
        <button class="arrow prev" id="carPrev">‹</button><button class="arrow next" id="carNext">›</button>
        <div class="dots">${BANNERS.map((_, i) => `<i class="${i === 0 ? "on" : ""}" data-i="${i}"></i>`).join("")}</div>
      </div>
      <div class="hero-side">
        <div class="hero-card"><div class="t">🎫 新人礼包</div><div class="d">注册即领 5 元无门槛券</div><a class="btn sm orange" href="register.html">立即领取</a></div>
        <div class="hero-card"><div class="t">🚚 极速配送</div><div class="d">满59免配送费 · 最快30分钟</div><div class="price">30<span style="font-size:13px">分钟达</span></div></div>
      </div>
    </section>

    <section class="quick-cats">
      ${CATEGORIES.slice(1).map(c => `<a href="category.html?cat=${encodeURIComponent(c)}"><span class="e">${CAT_EMOJI[c]}</span><span>${c}</span></a>`).join("")}
    </section>

    <section class="seckill">
      <div class="sk-title">⚡ 限时秒杀</div>
      <div class="sk-time">距结束 <b id="skH">00</b>:<b id="skM">00</b>:<b id="skS">00</b></div>
      <div class="sk-list">
        ${sk.map(p => `<a class="sk-item" href="detail.html?id=${p.id}"><img src="${p.img}" alt=""><div><div class="n">${esc(p.name)}</div><div class="p">¥${money(p.price)}</div></div></a>`).join("")}
      </div>
    </section>

    <section class="section">
      <div class="sec-head"><h2>热销榜单</h2><a class="more" href="category.html">查看全部 →</a></div>
      <div class="goods-grid">${hot.map(goodsCard).join("")}</div>
    </section>

    <section class="section">
      <div class="sec-head"><h2>为你推荐</h2><a class="more" href="category.html">更多好物 →</a></div>
      <div class="goods-grid">${rec.map(goodsCard).join("")}</div>
    </section>`;
  }
  function bindHome() {
    /* 轮播 */
    const car = $("#carousel"); if (!car) return;
    const slides = $$(".slide", car), dots = $$(".dots i", car);
    let idx = 0;
    function go(i) { idx = (i + slides.length) % slides.length; slides.forEach((s, k) => s.classList.toggle("on", k === idx)); dots.forEach((d, k) => d.classList.toggle("on", k === idx)); }
    $("#carPrev").onclick = () => go(idx - 1); $("#carNext").onclick = () => go(idx + 1);
    dots.forEach(d => d.onclick = () => go(Number(d.dataset.i)));
    clearInterval(carouselTimer); carouselTimer = setInterval(() => go(idx + 1), 4000);
    /* 秒杀倒计时到当天 24 点 */
    function tick() {
      const now = new Date(), end = new Date(now); end.setHours(24, 0, 0, 0);
      let s = Math.max(0, Math.floor((end - now) / 1000));
      const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60); s -= m * 60;
      const H = $("#skH"), M = $("#skM"), S = $("#skS");
      if (H) { H.textContent = String(h).padStart(2, "0"); M.textContent = String(m).padStart(2, "0"); S.textContent = String(s).padStart(2, "0"); }
    }
    tick(); clearInterval(skTimer); skTimer = setInterval(tick, 1000);
  }

  /* ============================================================
   * 页面：分类 / 搜索 / 排序
   * ============================================================ */
  function pageCategory() {
    const cat = qs.get("cat") || "全部";
    const kw = (qs.get("kw") || "").trim();
    const sort = qs.get("sort") || "default";
    let list = PRODUCTS.filter(p => (cat === "全部" || p.cat === cat) && (!kw || p.name.includes(kw) || p.desc.includes(kw) || p.cat.includes(kw)));
    if (sort === "sales") list.sort((a, b) => b.sales - a.sales);
    if (sort === "priceAsc") list.sort((a, b) => a.price - b.price);
    if (sort === "priceDesc") list.sort((a, b) => b.price - a.price);
    if (sort === "rating") list.sort((a, b) => b.rating - a.rating);

    const q = (k, v) => { const p = new URLSearchParams(); if (cat !== "全部") p.set("cat", cat); if (kw) p.set("kw", kw); if (v) p.set(k, v); return "category.html?" + p.toString(); };
    const catHref = c => { const p = new URLSearchParams(); if (c !== "全部") p.set("cat", c); if (kw) p.set("kw", kw); return "category.html" + (p.toString() ? "?" + p.toString() : ""); };
    return `
    <div class="crumb"><a href="index.html">首页</a> / <span>${kw ? "搜索“" + esc(kw) + "”" : esc(cat)}</span></div>
    <div class="filter-bar">
      <div class="filter-row"><span class="lab">分类</span>
        ${CATEGORIES.map(c => `<a class="${c === cat && !kw ? "active" : ""}" href="${catHref(c)}">${c}</a>`).join("")}
      </div>
      <div class="filter-row"><span class="lab">排序</span>
        <div class="sort-bar" style="margin-left:0">
          <a class="${sort === "default" ? "active" : ""}" href="${q("sort", "default")}">综合</a>
          <a class="${sort === "sales" ? "active" : ""}" href="${q("sort", "sales")}">销量</a>
          <a class="${sort === "priceAsc" ? "active" : ""}" href="${q("sort", "priceAsc")}">价格↑</a>
          <a class="${sort === "priceDesc" ? "active" : ""}" href="${q("sort", "priceDesc")}">价格↓</a>
          <a class="${sort === "rating" ? "active" : ""}" href="${q("sort", "rating")}">评分</a>
        </div>
      </div>
    </div>
    <div class="result-tip">${kw ? `搜索“<b>${esc(kw)}</b>”` : esc(cat)}，共找到 <b>${list.length}</b> 件商品</div>
    ${list.length ? `<div class="goods-grid">${list.map(goodsCard).join("")}</div>`
      : `<div class="empty"><div class="e">🔍</div><p>没有找到相关商品，换个关键词试试吧</p><a class="btn" href="category.html">查看全部商品</a></div>`}`;
  }

  /* ============================================================
   * 页面：商品详情
   * ============================================================ */
  const REVIEWS = [
    { name: "王**", star: 5, text: "新鲜度很好，包装严实，配送也快，晚上下单第二天一早就到了，会回购！", time: "2026-12-20" },
    { name: "李**", star: 5, text: "价格比楼下超市便宜，品质没话说，客服态度也很好，破损还包赔。", time: "2026-12-18" },
    { name: "张**", star: 4, text: "整体不错，分量足，就是希望能多一些进口品类，总体满意。", time: "2026-12-15" },
    { name: "陈**", star: 5, text: "社区团购很方便，老人不会用手机，我在外地也能帮家里下单，省心。", time: "2026-12-12" }
  ];
  function pageDetail() {
    const p = byId(qs.get("id"));
    if (!p) return `<div class="empty"><div class="e">🤔</div><p>商品不存在或已下架</p><a class="btn" href="category.html">返回商品列表</a></div>`;
    Store.addHistory(p.id); LXTracker.productImpression(p.id);
    const related = PRODUCTS.filter(x => x.cat === p.cat && x.id !== p.id).slice(0, 4);
    const qty = 1;
    return `
    <div class="crumb"><a href="index.html">首页</a> / <a href="category.html?cat=${encodeURIComponent(p.cat)}">${p.cat}</a> / <span>${esc(p.name)}</span></div>
    <section class="detail-wrap">
      <div class="detail-gallery">
        <div class="main-img"><img src="${p.img}" alt="${esc(p.name)}" onerror="this.style.display='none';this.nextElementSibling.style.display='grid'"><div class="fallback" style="display:none;font-size:110px">${p.emoji}</div></div>
      </div>
      <div class="detail-info">
        <h1>${esc(p.name)}</h1>
        <div class="goods-tags">${p.tags.map(t => `<em>${esc(t)}</em>`).join("")}</div>
        <div class="detail-price">
          <span class="sales">已售 ${p.sales} 件 · 库存 ${p.stock} 件</span>
          <span class="now"><small>¥</small>${money(p.price)}</span><span class="old">¥${money(p.oldPrice)}</span>
        </div>
        <ul class="detail-meta">
          <li><span class="k">商品分类</span><span>${p.cat}</span></li>
          <li><span class="k">用户评分</span><span class="stars">${stars(p.rating)}</span> ${p.rating} 分</li>
          <li><span class="k">配送方式</span><span>社区配送 · 最快30分钟</span></li>
          <li><span class="k">服务承诺</span><span>当日鲜达 · 破损包赔 · 7天无忧</span></li>
        </ul>
        <div style="display:flex;align-items:center;gap:16px;margin:18px 0">
          <span style="color:var(--muted)">数量</span>
          <div class="qty-picker">
            <button id="dMinus">−</button><input id="dQty" value="1" readonly><button id="dPlus">＋</button>
          </div>
          <span style="color:var(--muted);font-size:13px">库存 ${p.stock} 件</span>
        </div>
        <div class="detail-ops">
          <button class="btn orange" id="dAdd">🛒 加入购物车</button>
          <button class="btn red" id="dBuy">⚡ 立即购买</button>
          <button class="btn ghost" id="dFav">${Store.isFav(p.id) ? "❤ 已收藏" : "♡ 收藏"}</button>
        </div>
      </div>
    </section>
    <section class="detail-tabs">
      <div class="tab-head"><button class="on" data-tab="desc">商品详情</button><button data-tab="review">用户评价 (${REVIEWS.length})</button><button data-tab="param">规格参数</button></div>
      <div class="tab-body">
        <div data-pane="desc">
          <p style="font-size:15px;line-height:2;color:#4b5563">${esc(p.desc)}</p>
          <img src="${p.img}" alt="${esc(p.name)}" style="max-width:520px;border-radius:12px;margin:18px auto;display:block">
          <p style="color:var(--muted);line-height:2">📦 包装：标准生鲜包装，冷链/常温按品类配送；🚚 配送：本社区及周边3公里，满59元免配送费；↩️ 售后：商品破损、缺货可联系客服快速赔付。</p>
        </div>
        <div data-pane="review" class="hidden">
          ${REVIEWS.map(r => `<div class="review-item"><div class="review-head"><span class="avatar">${r.name[0]}</span><span class="name">${r.name}</span><span class="stars">${stars(r.star)}</span><span class="time">${r.time}</span></div><div style="color:#4b5563">${r.text}</div></div>`).join("")}
        </div>
        <div data-pane="param" class="hidden">
          <table class="data-table">
            <tr><th>商品名称</th><td>${esc(p.name)}</td><th>分类</th><td>${p.cat}</td></tr>
            <tr><th>参考价格</th><td>¥${money(p.price)}</td><th>原价</th><td>¥${money(p.oldPrice)}</td></tr>
            <tr><th>累计销量</th><td>${p.sales} 件</td><th>库存</th><td>${p.stock} 件</td></tr>
            <tr><th>用户评分</th><td>${p.rating} 分</td><th>配送范围</th><td>社区周边3公里</td></tr>
          </table>
        </div>
      </div>
    </section>
    <section class="section"><div class="sec-head"><h2>相关推荐</h2></div><div class="goods-grid">${related.map(goodsCard).join("")}</div></section>`;
  }
  function bindDetail() {
    const p = byId(qs.get("id")); if (!p) return;
    let qty = 1;
    const qInput = $("#dQty");
    $("#dMinus").onclick = () => { qty = Math.max(1, qty - 1); qInput.value = qty; };
    $("#dPlus").onclick = () => { qty = Math.min(p.stock, qty + 1); qInput.value = qty; };
    $("#dAdd").onclick = () => { Store.addCart(p.id, qty); updateBadge(); LXTracker.btnClick("加入购物车"); toast("已加入购物车 🛒"); };
    $("#dBuy").onclick = () => { Store.addCart(p.id, qty); sessionStorage.setItem("lx_buy_now", String(p.id)); location.href = "checkout.html?from=buy"; };
    $("#dFav").onclick = () => { const on = Store.toggleFav(p.id); $("#dFav").innerHTML = on ? "❤ 已收藏" : "♡ 收藏"; toast(on ? "已收藏" : "已取消"); };
    $$(".tab-head button").forEach(b => b.onclick = () => {
      $$(".tab-head button").forEach(x => x.classList.remove("on")); b.classList.add("on");
      $$("[data-pane]").forEach(x => x.classList.toggle("hidden", x.dataset.pane !== b.dataset.tab));
    });
  }

  /* ============================================================
   * 页面：购物车
   * ============================================================ */
  let selected = {};
  function pageCart() {
    const items = Store.cartItems();
    if (!items.length) return `<div class="empty"><div class="e">🛒</div><p>购物车还是空的，去挑些新鲜好物吧～</p><a class="btn" href="category.html">去逛逛</a></div>`;
    items.forEach(p => { if (selected[p.id] === undefined) selected[p.id] = true; });
    const selItems = items.filter(p => selected[p.id]);
    const total = selItems.reduce((s, p) => s + p.price * p.qty, 0);
    const allChecked = items.every(p => selected[p.id]);
    return `
    <div class="crumb"><a href="index.html">首页</a> / 购物车</div>
    <div class="cart-layout">
      <div class="cart-panel">
        <div class="cart-head"><label><input type="checkbox" id="checkAll" ${allChecked ? "checked" : ""}> 全选</label><span>商品信息</span><span>单价</span><span>数量</span><span>小计</span><span>操作</span></div>
        ${items.map(p => `
        <div class="cart-row" data-id="${p.id}">
          <label><input type="checkbox" class="chk" data-id="${p.id}" ${selected[p.id] ? "checked" : ""}></label>
          <div class="cart-prod"><img src="${p.img}" alt=""><div><a class="n" href="detail.html?id=${p.id}">${esc(p.name)}</a><div class="s">${p.cat} · 库存${p.stock}</div></div></div>
          <div class="cart-price">¥${money(p.price)}</div>
          <div class="qty-cell"><div class="qty-picker"><button data-action="qty-minus" data-id="${p.id}">−</button><input value="${p.qty}" readonly><button data-action="qty-plus" data-id="${p.id}">＋</button></div></div>
          <div class="cart-subtotal">¥${money(p.price * p.qty)}</div>
          <div><button data-action="cart-remove" data-id="${p.id}" style="color:var(--muted);font-size:13px">删除</button></div>
        </div>`).join("")}
      </div>
      <aside class="cart-side">
        <h3>订单结算</h3>
        <div class="sum-line"><span>已选商品</span><span>${selItems.reduce((a, p) => a + p.qty, 0)} 件</span></div>
        <div class="sum-line"><span>商品总额</span><span>¥${money(total)}</span></div>
        <div class="sum-line"><span>配送费</span><span>${total >= 59 || total === 0 ? "免运费" : "¥6.00"}</span></div>
        <div class="coupon-line"><select id="cartCoupon"><option value="">不使用优惠券</option>${Store.getCoupons().map(id => { const c = COUPONS.find(x => x.id === id); return c ? `<option value="${c.id}" ${total >= c.threshold ? "" : "disabled"}>${c.name}（满${c.threshold}可用）</option>` : ""; }).join("")}</select></div>
        <div class="sum-line total"><span>合计</span><b id="cartTotal">¥${money(total + (total >= 59 || total === 0 ? 0 : 6))}</b></div>
        <div class="checkout-bar"><button class="btn orange" id="goCheckout" ${selItems.length ? "" : "disabled"}>去结算 (${selItems.reduce((a, p) => a + p.qty, 0)})</button></div>
        <p class="form-tip">💡 满59元免配送费；本页为模拟结算，不产生真实支付。</p>
      </aside>
    </div>`;
  }
  function bindCart() {
    const checkAll = $("#checkAll");
    if (checkAll) checkAll.onchange = () => { Store.cartItems().forEach(p => selected[p.id] = checkAll.checked); render(); };
    $$(".chk").forEach(c => c.onchange = () => { selected[Number(c.dataset.id)] = c.checked; render(); });
    const go = $("#goCheckout");
    if (go) go.onclick = () => {
      const ids = Store.cartItems().filter(p => selected[p.id]).map(p => p.id).join(",");
      const cp = $("#cartCoupon").value;
      location.href = "checkout.html?ids=" + ids + (cp ? "&coupon=" + cp : "");
    };
    const cp = $("#cartCoupon");
    if (cp) cp.onchange = () => {
      const total = Store.cartItems().filter(p => selected[p.id]).reduce((s, p) => s + p.price * p.qty, 0);
      const c = COUPONS.find(x => x.id === cp.value);
      const fee = total >= 59 ? 0 : 6;
      const disc = c && total >= c.threshold ? c.amount : 0;
      $("#cartTotal").textContent = "¥" + money(total + fee - disc);
    };
  }

  /* ============================================================
   * 页面：结算下单
   * ============================================================ */
  /* 解析本次结算的商品 id：购物车勾选(ids) 或 立即购买(from=buy) */
  function checkoutIds() {
    let ids = (qs.get("ids") || "").split(",").map(Number).filter(Boolean);
    if (!ids.length && qs.get("from") === "buy") {
      const bn = sessionStorage.getItem("lx_buy_now");
      if (bn) ids = [Number(bn)];
    }
    return ids;
  }
  function pageCheckout() {
    const user = Store.getUser();
    const ids = checkoutIds();
    let items = Store.cartItems();
    if (ids.length) items = items.filter(p => ids.includes(p.id));
    if (!items.length) return `<div class="empty"><div class="e">📝</div><p>没有待结算的商品</p><a class="btn" href="category.html">去购物</a></div>`;
    const addr = Store.getAddr();
    const goodsTotal = items.reduce((s, p) => s + p.price * p.qty, 0);
    const fee = goodsTotal >= 59 ? 0 : 6;
    const couponId = qs.get("coupon") || "";
    const coupon = COUPONS.find(c => c.id === couponId && goodsTotal >= c.threshold);
    const discount = coupon ? coupon.amount : 0;
    const pay = goodsTotal + fee - discount;
    const here = "checkout.html" + location.search;
    const loginTip = user ? "" : `<div class="mock-note login-tip">👤 你正在以<b>游客</b>身份结算，订单仅保存在本机浏览器。可先 <a href="login.html?redirect=${encodeURIComponent(here)}">登录 / 注册</a> 后再下单，也可以直接提交订单。</div>`;
    return `
    <div class="crumb"><a href="cart.html">购物车</a> / 确认订单</div>
    ${loginTip}
    <section class="addr-card">
      <div class="icon">📍</div>
      ${addr ? `<div class="info"><div class="name">${esc(addr.name)}<span>${esc(addr.phone)}</span></div><div class="detail">${esc(addr.region)} ${esc(addr.detail)}</div></div>`
        : `<div class="info"><div class="name">尚未填写收货地址</div><div class="detail">请在下方填写，便于模拟配送</div></div>`}
      <button class="btn ghost sm edit" id="addrToggle">${addr ? "修改地址" : "填写地址"}</button>
    </section>
    <section class="order-goods" id="addrFormBox" style="${addr ? "display:none" : ""}">
      <h3>收货地址</h3>
      <div class="form-row"><label>收货人</label><input id="aName" value="${addr ? esc(addr.name) : (user ? esc(user.name) : "")}" placeholder="请输入收货人姓名"></div>
      <div class="form-row"><label>手机号</label><input id="aPhone" value="${addr ? esc(addr.phone) : ""}" placeholder="请输入手机号" maxlength="11"></div>
      <div class="form-row"><label>所在区域</label><input id="aRegion" value="${addr ? esc(addr.region) : "辽宁省沈阳市和平区"}" placeholder="省 / 市 / 区"></div>
      <div class="form-row"><label>详细地址</label><input id="aDetail" value="${addr ? esc(addr.detail) : ""}" placeholder="小区 / 楼栋 / 门牌号"></div>
      <button class="btn sm" id="saveAddr">保存地址</button>
    </section>
    <section class="order-goods">
      <h3>商品清单</h3>
      ${items.map(p => `<div class="og-row"><img src="${p.img}" alt=""><div class="n">${esc(p.name)}</div><div class="q">×${p.qty}</div><div class="p">¥${money(p.price * p.qty)}</div></div>`).join("")}
    </section>
    <section class="order-goods">
      <h3>费用明细</h3>
      <div class="sum-line"><span>商品总额</span><span>¥${money(goodsTotal)}</span></div>
      <div class="sum-line"><span>配送费</span><span>${fee === 0 ? "免运费" : "¥" + money(fee)}</span></div>
      <div class="sum-line"><span>优惠券${coupon ? "（" + coupon.name + "）" : ""}</span><span style="color:var(--red)">-${money(discount)}</span></div>
      <div class="sum-line total"><span>应付（模拟）</span><b>¥${money(pay)}</b></div>
      <div style="margin-top:16px;display:flex;gap:12px;justify-content:flex-end">
        <a class="btn line" href="cart.html">返回购物车</a>
        <button class="btn orange" id="submitOrder">提交订单（模拟支付）</button>
      </div>
      <p class="form-tip">🔒 本项目不接入真实支付，点击提交仅在本地生成一条模拟订单。</p>
    </section>`;
  }
  function bindCheckout() {
    const addr = Store.getAddr();
    const toggle = $("#addrToggle"); if (toggle) toggle.onclick = () => { const b = $("#addrFormBox"); b.style.display = b.style.display === "none" ? "block" : "none"; };
    const saveAddr = $("#saveAddr");
    if (saveAddr) saveAddr.onclick = () => {
      const a = { name: $("#aName").value.trim(), phone: $("#aPhone").value.trim(), region: $("#aRegion").value.trim(), detail: $("#aDetail").value.trim() };
      if (!a.name || !/^1\d{10}$/.test(a.phone) || !a.region || !a.detail) return toast("请完整填写地址，手机号为11位");
      Store.saveAddr(a); toast("地址已保存"); render();
    };
    const submit = $("#submitOrder");
    if (submit) submit.onclick = async () => {
      const a = Store.getAddr();
      if (!a) { toast("请先填写并保存收货地址"); $("#addrFormBox").style.display = "block"; return; }
      const ids = checkoutIds();
      let items = Store.cartItems(); if (ids.length) items = items.filter(p => ids.includes(p.id));
      const goodsTotal = items.reduce((s, p) => s + p.price * p.qty, 0);
      const fee = goodsTotal >= 59 ? 0 : 6;
      const couponId = qs.get("coupon") || "";
      const coupon = COUPONS.find(c => c.id === couponId && goodsTotal >= c.threshold);
      const discount = coupon ? coupon.amount : 0;
      const buyer = (Store.getUser() && Store.getUser().name) || "游客";
      const order = {
        no: "LX" + Date.now().toString().slice(-10),
        time: new Date().toLocaleString("zh-CN", { hour12: false }),
        buyer,
        items: items.map(p => ({ id: p.id, name: p.name, img: p.img, price: p.price, qty: p.qty })),
        goodsTotal, fee, discount, pay: goodsTotal + fee - discount,
        addr: a, status: "待发货", payMethod: "模拟在线支付"
      };
      Store.createOrder(order);
      if (couponId) Store.useCoupon(couponId);
      Store.clearCart(items.map(p => p.id));
      sessionStorage.removeItem("lx_buy_now");
      LXTracker.btnClick("提交订单");
      toast("下单成功！");
      location.href = "orders.html?new=" + order.no;
    };
  }

  /* ============================================================
   * 页面：我的订单
   * ============================================================ */
  function pageOrders() {
    const orders = Store.getOrders();
    const fresh = qs.get("new");
    const tabs = ["全部", "待发货", "已完成", "已取消"];
    const st = tabs.includes(qs.get("st")) ? qs.get("st") : "全部";
    const countOf = s => s === "全部" ? orders.length : orders.filter(o => o.status === s).length;
    const list = st === "全部" ? orders : orders.filter(o => o.status === st);
    if (!orders.length) return `<div class="empty"><div class="e">📦</div><p>还没有订单，快去下一单模拟体验吧</p><a class="btn" href="category.html">去购物</a></div>`;
    return `
    ${fresh ? `<div class="mock-note" style="background:var(--green-l);border-color:#b7ebc6;color:var(--green-d)">✅ 订单 <b>${esc(fresh)}</b> 提交成功！这是一条本地模拟订单，可在下方“确认收货”体验完整流程。</div>` : ""}
    <div class="crumb"><a href="index.html">首页</a> / 我的订单</div>
    <div class="order-tabs">
      ${tabs.map(t => `<a class="${st === t ? "active" : ""}" href="orders.html?st=${encodeURIComponent(t)}">${t}<em>${countOf(t)}</em></a>`).join("")}
    </div>
    ${list.length ? list.map(o => `
      <div class="order-item ${o.status === "已取消" ? "is-cancel" : ""}">
        <div class="order-top"><span>订单号：${o.no}</span><span>${o.time}</span><span class="order-status ${o.status === "已完成" ? "done" : o.status === "已取消" ? "cancel" : ""}">${o.status}</span></div>
        ${o.items.map(it => `<div class="og-row"><img src="${it.img}" alt=""><div class="n">${esc(it.name)}</div><div class="q">×${it.qty}</div><div class="p">¥${money(it.price * it.qty)}</div></div>`).join("")}
        <div class="order-foot">
          <div style="font-size:13px;color:var(--muted)">${o.buyer ? `🧑‍🦱 下单人：${esc(o.buyer)} · ` : ""}📍 ${esc(o.addr.name)} ${esc(o.addr.phone)} · ${esc(o.addr.region)}${esc(o.addr.detail)}</div>
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
            <span class="total">实付 <b>¥${money(o.pay)}</b></span>
            ${o.status === "待发货" ? `<button class="btn sm line" style="color:var(--red);border-color:#f3c6c6" data-action="order-cancel" data-no="${o.no}">取消订单</button>
              <button class="btn sm ghost" data-action="order-confirm" data-no="${o.no}">确认收货</button>` : ""}
            <button class="btn sm line" data-action="order-rebuy" data-no="${o.no}">再次购买</button>
          </div>
        </div>
      </div>`).join("")
      : `<div class="empty"><div class="e">🗂️</div><p>当前“${st}”分类下还没有订单</p><a class="btn" href="category.html">去购物</a></div>`}`;
  }

  /* ============================================================
   * 页面：收藏 + 浏览历史
   * ============================================================ */
  function pageFavorites() {
    const fav = Store.getFav().map(byId).filter(Boolean);
    const hist = Store.getHistory().map(byId).filter(Boolean);
    return `
    <div class="crumb"><a href="index.html">首页</a> / 我的收藏</div>
    <section class="section">
      <div class="sec-head"><h2>我的收藏 (${fav.length})</h2></div>
      ${fav.length ? `<div class="goods-grid fav-grid">${fav.map(goodsCard).join("")}</div>` : `<div class="empty"><div class="e">💚</div><p>还没有收藏商品，点击商品右上角 ♡ 即可收藏</p><a class="btn" href="category.html">去发现好物</a></div>`}
    </section>
    ${hist.length ? `<section class="section"><div class="sec-head"><h2>最近浏览</h2></div><div class="goods-grid">${hist.slice(0, 4).map(goodsCard).join("")}</div></section>` : ""}`;
  }

  /* ============================================================
   * 页面：登录 / 注册
   * ============================================================ */
  function pageLogin() {
    const user = Store.getUser();
    if (user) {
      const orders = Store.getOrders();
      const addr = Store.getAddr();
      const maskPhone = user.phone ? user.phone.replace(/^(\d{3})\d{4}(\d{4})$/, "$1****$2") : "";
      return `<div class="form-card profile-card">
        <div class="profile-head">
          <div class="avatar">${esc((user.name || "游").slice(0, 1))}</div>
          <div>
            <h2>你好，${esc(user.name)}</h2>
            <p class="sub">${maskPhone ? esc(maskPhone) + " · " : ""}${user.registered ? "已注册账号" : "本地体验账号"}${user.createdAt ? " · 注册于 " + esc(user.createdAt) : ""}</p>
          </div>
        </div>
        <div class="profile-stats">
          <a href="orders.html"><b>${orders.length}</b><span>全部订单</span></a>
          <a href="orders.html?st=${encodeURIComponent("待发货")}"><b>${orders.filter(o => o.status === "待发货").length}</b><span>待发货</span></a>
          <a href="orders.html?st=${encodeURIComponent("已完成")}"><b>${orders.filter(o => o.status === "已完成").length}</b><span>已完成</span></a>
          <a href="favorites.html"><b>${Store.getFav().length}</b><span>我的收藏</span></a>
          <a href="cart.html"><b>${Store.cartCount()}</b><span>购物车</span></a>
        </div>
        <div class="profile-grid">
          <section class="profile-box" id="addr">
            <h3>📍 收货地址</h3>
            ${addr ? `<div class="addr-card" style="box-shadow:none;border:1px solid #eef0f3;margin:0 0 14px">
              <div class="icon">📍</div>
              <div class="info"><div class="name">${esc(addr.name)}<span>${esc(addr.phone)}</span></div><div class="detail">${esc(addr.region)} ${esc(addr.detail)}</div></div>
            </div>` : `<p class="muted" style="font-size:13px;margin:0 0 14px">尚未保存收货地址，可在下方添加，下单时自动带出。</p>`}
            <div class="form-row"><label>收货人</label><input id="aName" value="${addr ? esc(addr.name) : esc(user.name || "")}" placeholder="请输入收货人姓名"></div>
            <div class="form-row"><label>手机号</label><input id="aPhone" maxlength="11" value="${addr ? esc(addr.phone) : ""}" placeholder="请输入11位手机号"></div>
            <div class="form-row"><label>所在区域</label><input id="aRegion" value="${addr ? esc(addr.region) : "辽宁省沈阳市和平区"}" placeholder="省 / 市 / 区"></div>
            <div class="form-row"><label>详细地址</label><input id="aDetail" value="${addr ? esc(addr.detail) : ""}" placeholder="小区 / 楼栋 / 门牌号"></div>
            <button class="btn sm" id="saveProfileAddr">💾 保存地址</button>
          </section>
          <section class="profile-box">
            <h3>⚙️ 账号与安全</h3>
            <p class="form-tip" style="margin-top:0">本项目为纯前端课程实践：账号、密码、订单与地址仅保存在当前浏览器的 localStorage 中，<b>不上传服务器、不连接数据库</b>，清除浏览器数据后会丢失；请勿使用真实密码。</p>
            <a class="btn ghost block" href="register.html" style="margin-top:12px">注册新账号 / 切换账号</a>
            <button class="btn red block" data-action="logout" style="margin-top:10px">🚪 退出登录</button>
            <a class="btn line block" href="index.html" style="margin-top:10px">返回首页继续购物</a>
          </section>
        </div>
      </div>`;
    }
    return `<div class="form-card">
      <h2>欢迎回来</h2><p class="sub">登录邻里优选，开启便民购物</p>
      <form id="loginForm">
        <div class="form-row"><label>手机号 / 用户名</label><input id="liName" placeholder="请输入手机号或用户名" autocomplete="username"></div>
        <div class="form-row"><label>密码</label><input id="liPwd" type="password" placeholder="请输入密码" autocomplete="current-password"></div>
        <div class="form-err" id="liErr"></div>
        <button class="btn block" type="submit">登 录</button>
      </form>
      <div id="liExtra"></div>
      <div class="form-switch">还没有账号？<a href="register.html">立即注册</a></div>
      <p class="form-tip">演示说明：本项目不连接数据库。已注册账号需校验密码；未注册账号可点“一键体验演示账号”直接进入，信息仅保存在本机浏览器。</p>
      <button class="btn ghost block" style="margin-top:10px" id="demoLogin">⚡ 一键体验演示账号</button>
    </div>`;
  }
  function bindLogin() {
    const saveAddr = $("#saveProfileAddr");
    if (saveAddr) saveAddr.onclick = () => {
      const a = { name: $("#aName").value.trim(), phone: $("#aPhone").value.trim(), region: $("#aRegion").value.trim(), detail: $("#aDetail").value.trim() };
      if (!a.name || !/^1\d{10}$/.test(a.phone) || !a.region || !a.detail) return toast("请完整填写地址，手机号为11位");
      Store.saveAddr(a); toast("地址已保存"); render();
    };
    if (location.hash === "#addr") setTimeout(() => { const el = $("#addr"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 80);
    const f = $("#loginForm"); if (!f) return;
    const err = $("#liErr"), extra = $("#liExtra");
    const afterLogin = () => { location.href = qs.get("redirect") || "index.html"; };
    f.onsubmit = e => {
      e.preventDefault();
      const name = $("#liName").value.trim(), pwd = $("#liPwd").value;
      err.textContent = ""; extra.innerHTML = "";
      if (!name || !pwd) { err.textContent = "请输入账号和密码"; return; }
      const r = Store.loginAccount(name, pwd);
      if (r.ok) { toast("登录成功"); afterLogin(); return; }
      if (r.code === "bad_pwd") { err.textContent = r.msg; return; }
      const isPhone = /^1\d{10}$/.test(name);
      err.textContent = "该账号尚未注册";
      extra.innerHTML = `<div class="reg-guide">
        <p>检测到「${esc(name)}」还没有注册，你可以先注册一个本地账号，或使用体验账号直接进入：</p>
        <div class="reg-guide-ops">
          <a class="btn sm" href="register.html?phone=${encodeURIComponent(isPhone ? name : "")}&name=${encodeURIComponent(isPhone ? "" : name)}">📝 去注册</a>
          <button type="button" class="btn sm ghost" id="guestLogin">⚡ 先用体验账号进入</button>
        </div></div>`;
      const g = $("#guestLogin");
      if (g) g.onclick = () => { Store.loginGuest("体验用户"); toast("已进入体验账号"); afterLogin(); };
    };
    const demo = $("#demoLogin");
    if (demo) demo.onclick = () => { Store.loginGuest("体验用户"); toast("已使用演示账号登录"); afterLogin(); };
  }
  function pageRegister() {
    const user = Store.getUser();
    if (user) return `<div class="form-card">
      <h2>当前已登录</h2><p class="sub">你已登录为「${esc(user.name)}」，如需注册新账号请先退出当前账号。</p>
      <a class="btn block" href="login.html">进入个人中心</a>
      <button class="btn ghost block" data-action="logout" style="margin-top:10px">退出并切换账号</button>
    </div>`;
    const prePhone = qs.get("phone") || "", preName = qs.get("name") || "";
    return `<div class="form-card">
      <h2>创建账号</h2><p class="sub">注册即领 5 元新人无门槛券（仅本机演示）</p>
      <form id="regForm">
        <div class="form-row"><label>用户名</label><input id="rgName" value="${esc(preName)}" placeholder="请设置用户名" autocomplete="username" required></div>
        <div class="form-row"><label>手机号</label><input id="rgPhone" maxlength="11" value="${esc(prePhone)}" placeholder="请输入11位手机号" autocomplete="tel" required></div>
        <div class="form-row"><label>设置密码</label><input id="rgPwd" type="password" placeholder="至少6位" autocomplete="new-password" required></div>
        <div class="form-row"><label>确认密码</label><input id="rgPwd2" type="password" placeholder="请再次输入密码" autocomplete="new-password" required></div>
        <div class="form-err" id="rgErr"></div>
        <button class="btn block" type="submit">注册并登录</button>
      </form>
      <div class="form-switch">已有账号？<a href="login.html">返回登录</a></div>
      <p class="form-tip">账号信息仅保存在当前浏览器（localStorage），不连接数据库；请勿使用真实密码。</p>
    </div>`;
  }
  function bindRegister() {
    const f = $("#regForm"); if (!f) return;
    f.onsubmit = e => {
      e.preventDefault();
      const name = $("#rgName").value.trim(), phone = $("#rgPhone").value.trim(),
        pwd = $("#rgPwd").value, pwd2 = $("#rgPwd2").value, err = $("#rgErr");
      if (!name) return err.textContent = "请输入用户名";
      if (!/^1\d{10}$/.test(phone)) return err.textContent = "请输入正确的11位手机号";
      if (pwd.length < 6) return err.textContent = "密码至少6位";
      if (pwd !== pwd2) return err.textContent = "两次输入的密码不一致";
      const r = Store.register({ name, phone, pwd });
      if (!r.ok) return err.textContent = r.msg;
      Store.login({ name, phone, registered: true, createdAt: r.user.createdAt });
      toast("注册成功，已自动登录并领取 5 元券");
      location.href = qs.get("redirect") || "index.html";
    };
  }

  /* ============================================================
   * 页面：关于 / 联系
   * ============================================================ */
  function pageAbout() {
    return `<section class="prose">
      <h2>项目简介</h2>
      <p>“邻里优选”是面向城市社区的本地线上超市虚拟实践项目，聚焦社区 3 公里生活圈，覆盖新鲜果蔬、肉禽蛋品、乳品烘焙、休闲零食、粮油调味、日用百货六大品类，模拟“线上下单—就近配送—售后保障”的完整购物流程。</p>
      <h2>建设目标</h2>
      <ul><li>验证社区生鲜电商“小而美、快送达、强信任”的商业模式；</li><li>完成网站策划、页面建设、推广模拟与数据分析的全流程实践；</li><li>以纯静态、零数据库、零真实交易的方式低成本演示完整系统。</li></ul>
      <h2>技术方案</h2>
      <p>采用 HTML5 + CSS3 + 原生 JavaScript 构建，使用 localStorage 模拟数据库，使用 GitHub Pages 托管并绑定免费二级域名；站长统计由自研 LX-Tracker 模块真实采集本机访问行为，并通过免费 IP 接口实时查询当前访客归属地；同时已接入百度统计，可在统计页进入其后台查看全网访客数据。</p>
      <h2>虚拟声明</h2>
      <p>本网站为课程综合创新实践的虚拟项目，商品、价格、订单、用户与交易数据均为演示用途，不代表真实经营，不发生真实支付与配送；站长统计页展示的访问行为与 IP 归属地为真实采集 / 实时查询结果。</p>
    </section>`;
  }
  function pageContact() {
    const msgs = Store.getMsgs();
    return `<div class="contact-grid">
      <section class="prose contact-info" style="margin:0">
        <h2>联系我们</h2>
        <div class="ci"><span class="e">📍</span><div><b>配送地址</b><span>辽宁省沈阳市和平区·邻里社区（虚拟地址）</span></div></div>
        <div class="ci"><span class="e">📞</span><div><b>客服热线</b><span>400-000-0000（模拟）</span></div></div>
        <div class="ci"><span class="e">✉️</span><div><b>商务邮箱</b><span>service@linli-demo.test</span></div></div>
        <div class="ci"><span class="e">🕗</span><div><b>服务时间</b><span>每日 08:00 – 21:00</span></div></div>
      </section>
      <section class="prose" style="margin:0">
        <h2>意见留言</h2>
        <form id="msgForm">
          <div class="form-row"><label>称呼</label><input id="mName" required placeholder="您的称呼"></div>
          <div class="form-row"><label>联系方式</label><input id="mContact" required placeholder="手机号 / 微信"></div>
          <div class="form-row"><label>留言内容</label><textarea id="mMsg" required placeholder="对商品、配送或网站的建议…"></textarea></div>
          <button class="btn" type="submit">提交留言</button>
        </form>
        ${msgs.length ? `<div style="margin-top:22px"><h2 style="font-size:16px">本机留言（${msgs.length}）</h2>${msgs.map(m => `<div class="msg-item"><div class="mh"><span><b>${esc(m.name)}</b> · ${esc(m.contact)}</span><span>${m.time}</span></div><div>${esc(m.msg)}</div></div>`).join("")}</div>` : ""}
      </section>
    </div>`;
  }
  function bindContact() {
    const f = $("#msgForm"); if (!f) return;
    f.onsubmit = e => { e.preventDefault(); Store.addMsg({ name: $("#mName").value.trim(), contact: $("#mContact").value.trim(), msg: $("#mMsg").value.trim(), time: new Date().toLocaleString("zh-CN", { hour12: false }) }); toast("留言已提交（模拟）"); render(); };
  }

  /* ============================================================
   * 页面：站长统计看板
   * ============================================================ */
  function lineChart(week) {
    const w = 320, h = 120, pad = 24;
    const max = Math.max(...week.map(d => d.pv)) * 1.15;
    const pts = week.map((d, i) => {
      const x = pad + i * ((w - pad * 2) / (week.length - 1));
      const y = h - pad - (d.pv / max) * (h - pad * 2);
      return [x, y];
    });
    const line = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    const area = line + ` L${pts[pts.length - 1][0]} ${h - pad} L${pts[0][0]} ${h - pad} Z`;
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="180">
      <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#16a34a" stop-opacity=".28"/><stop offset="100%" stop-color="#16a34a" stop-opacity="0"/></linearGradient></defs>
      ${[0.25, 0.5, 0.75].map(r => `<line x1="${pad}" y1="${h - pad - r * (h - pad * 2)}" x2="${w - pad}" y2="${h - pad - r * (h - pad * 2)}" stroke="#eef1f5"/>`).join("")}
      <path d="${area}" fill="url(#g1)"/><path d="${line}" fill="none" stroke="#16a34a" stroke-width="2.5"/>
      ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="#fff" stroke="#16a34a" stroke-width="2"/>`).join("")}
      ${week.map((d, i) => `<text x="${pts[i][0]}" y="${h - 6}" font-size="9" fill="#8a94a6" text-anchor="middle">${d.day}</text>`).join("")}
    </svg>`;
  }
  function emptyPanel(text, sub) {
    return `<div class="empty" style="padding:32px 16px"><div class="e">📭</div><p style="margin-bottom:6px">${text}</p>${sub ? `<p class="muted" style="font-size:12px;line-height:1.7">${sub}</p>` : ""}</div>`;
  }
  function pageStats() {
    const d = LXTracker.getDashboard();
    const hasWeek = d.week.some(x => x.pv > 0 || x.uv > 0 || x.clicks > 0);
    const maxRegion = Math.max(...d.regions.map(r => r.value), 0);
    const maxHeat = Math.max(...d.heat.map(h => h.value), 0);
    const maxProd = Math.max(...d.hotProducts.map(p => p.clicks), 0);
    const donutColors = ["#16a34a", "#4ade80", "#ff8a3d", "#3b82f6", "#a78bfa", "#f472b6"];
    let acc = 0;
    const donut = d.sources.map((s, i) => { const seg = `${donutColors[i % donutColors.length]} ${acc}% ${acc + s.pct}%`; acc += s.pct; return seg; }).join(",");
    const ipOk = d.ipInfo.status === "ok";
    const ipFail = d.ipInfo.status === "fail";
    return `
    <div class="dash-head">
      <div><h1>📊 站长数据分析中心</h1><p>本机真实访问行为 · 当前访客 IP 归属地 · 来源渠道 · 点击热区 · 停留时长</p></div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:flex-end">
        <span class="tool-tag">🧩 LX-Tracker 本机采集</span>
        <a class="btn sm" href="https://tongji.baidu.com/" target="_blank" rel="noopener">📈 百度统计后台 · 全网数据 ↗</a>
      </div>
    </div>
    <div class="mock-note">
      <b>数据口径说明：</b>本页<b>不包含任何模拟数据</b>。PV / UV / 商品与按钮点击 / 曝光 / 停留时长 / 设备 / 来源 / 页面浏览 / 访问日志，均由 LX-Tracker 在访客真实访问时记录于本机浏览器（localStorage）；
      当前访客的公网 IP、归属地与运营商由免费接口 <b>ipip.net / ipwho.is / ip.sb</b>（国内优先，含太平洋网络兜底）由浏览器实时查询，仅查询当前访客，不经过本网站服务器、不入库。
      纯静态网站无法在本页直接读取<b>其他访客</b>的 IP、跨访客地域分布、全网来源占比、历史趋势与点击热力图，相关模块在没有真实样本时显示空状态。本站已接入专业站长工具 <b>百度统计</b>（站点 ID <code>44dc2f91465dbeb0c11f856291cb07aa</code>，各页面已加载其官方统计脚本），全网 PV/UV、来源渠道、地域分布、访客画像、热力图与实时在线等汇总数据，请点击右上角“百度统计后台”登录查看（tongji.baidu.com）。
      两者分工互补：<b>LX-Tracker 看板</b>呈现当前浏览器的实时行为明细，<b>百度统计</b>呈现跨设备、跨访客的全站流量分析。
    </div>

    <div class="stat-grid">
      <div class="stat-card"><div class="ico" style="background:#eafaf0">👁️</div><div class="num">${d.pv.toLocaleString()}</div><div class="lab">浏览量 PV（本机）</div><div class="trend">累计页面浏览次数</div></div>
      <div class="stat-card"><div class="ico" style="background:#eef4ff">👤</div><div class="num">${d.uv.toLocaleString()}</div><div class="lab">独立访客 UV（本机）</div><div class="trend">同一浏览器计 1 人</div></div>
      <div class="stat-card"><div class="ico" style="background:#fff3e8">🌐</div><div class="num">${d.ipCount.toLocaleString()}</div><div class="lab">独立公网 IP</div><div class="trend">${ipOk ? "当前 IP 已真实定位" : ipFail ? "IP 接口当前不可用" : "正在查询当前 IP…"}</div></div>
      <div class="stat-card"><div class="ico" style="background:#fef2f2">🖱️</div><div class="num">${d.clicks.toLocaleString()}</div><div class="lab">商品点击（真实）</div><div class="trend">点击率 CTR ${d.ctr}% · 曝光 ${d.impressions}</div></div>
      <div class="stat-card"><div class="ico" style="background:#f5f3ff">⏱️</div><div class="num">${d.avgStay}s</div><div class="lab">平均停留时长</div><div class="trend">按 PV 平均 · ${d.device.device} / ${d.device.browser}</div></div>
    </div>

    <div class="dash-grid">
      <div class="panel"><h3>近 7 日访问趋势 <span class="sub">本机真实每日记录</span></h3>
        ${hasWeek ? `${lineChart(d.week)}
        <table class="data-table" style="margin-top:10px"><thead><tr><th>日期</th><th>UV</th><th>PV</th><th>点击</th></tr></thead>
        <tbody>${d.week.map(x => `<tr><td>${x.day}</td><td>${x.uv}</td><td>${x.pv}</td><td>${x.clicks}</td></tr>`).join("")}</tbody></table>`
        : emptyPanel("暂无访问趋势数据", "在本站浏览若干页面后，系统将按日真实统计 PV / UV / 点击并生成趋势曲线。")}
      </div>
      <div class="panel"><h3>来源渠道占比 <span class="sub">真实来源（referrer / UTM）</span></h3>
        ${d.sources.length ? `<div class="donut-wrap">
          <div style="width:150px;height:150px;border-radius:50%;background:conic-gradient(${donut});position:relative;flex:none">
            <div style="position:absolute;inset:26px;background:#fff;border-radius:50%;display:grid;place-items:center;text-align:center"><div><b style="font-size:20px">${d.sampleSize}</b><div class="muted" style="font-size:11px">访问日志</div></div></div>
          </div>
          <div class="legend">${d.sources.map((s, i) => `<div class="li"><span class="dot" style="background:${donutColors[i % donutColors.length]}"></span>${esc(s.name)}<b>${s.pct}%（${s.value}次）</b></div>`).join("")}</div>
        </div>`
        : emptyPanel("暂无来源数据", "从搜索引擎 / 社交网站跳入，或访问带 <code>?utm_source=渠道名</code> 的推广链接后，这里会显示真实渠道占比。")}
      </div>
    </div>

    <div class="dash-grid">
      <div class="panel"><h3>访客地域分布 <span class="sub">基于本机真实访问日志</span></h3>
        ${d.regions.length ? d.regions.map(r => `<div class="bar-row"><div class="bl"><span>${esc(r.name)}</span><span>${r.pct}% · ${r.value}次</span></div><div class="bar"><i style="width:${(r.value / maxRegion * 100).toFixed(1)}%"></i></div></div>`).join("")
          : emptyPanel("暂无地域数据", "当前访客 IP 归属地查询成功后在此显示；跨访客的全网地域分布请登录百度统计后台查看。")}
      </div>
      <div class="panel"><h3>设备与浏览器 <span class="sub">真实读取 UA</span></h3>
        <button class="btn sm ghost" id="ipRetry" style="margin-bottom:12px">🔄 重新查询当前 IP 归属地</button>
        ${d.devices.length ? d.devices.map(x => `<div class="bar-row"><div class="bl"><span>${esc(x.name)}</span><span>${x.pct}% · ${x.value}次</span></div><div class="bar blue"><i style="width:${x.pct}%"></i></div></div>`).join("")
          : `<div class="bar-row"><div class="bl"><span>${d.device.device}</span><span>100%</span></div><div class="bar blue"><i style="width:100%"></i></div></div>`}
        <div class="sum-line" style="margin-top:14px"><span>当前设备</span><b>${d.device.device} · ${d.device.os} · ${d.device.browser}</b></div>
        <div class="sum-line"><span>当前公网 IP</span><b class="ip" style="font-family:monospace">${ipOk ? esc(d.visitor.ip) : ipFail ? "未获取" : "查询中…"}</b></div>
        <div class="sum-line"><span>归属地 / 运营商</span><b>${ipOk ? esc(d.visitor.region) + " · " + esc(d.visitor.isp || "未知运营商") : esc(d.visitor.region)}</b></div>
        <div class="sum-line"><span>首次来源</span><b>${esc(d.visitor.source)}</b></div>
        <p class="muted" style="font-size:11px;margin-top:8px">IP 与归属地由 ${ipOk ? esc(d.ipInfo.provider) + " 实时查询" : "公共免费接口实时查询（失败时不显示任何虚构地址）"}，仅作用于当前访客。</p>
      </div>
    </div>

    <div class="dash-grid">
      <div class="panel"><h3>热门商品点击 TOP6 <span class="sub">本机真实点击</span></h3>
        ${d.hotProducts.length ? d.hotProducts.map((p, i) => `<div class="bar-row" style="display:flex;align-items:center;gap:12px">
          <span style="width:20px;font-weight:800;color:${i < 3 ? "var(--orange)" : "var(--muted)"}">${i + 1}</span>
          <img src="${p.img}" style="width:38px;height:38px;border-radius:8px;object-fit:cover" alt="">
          <div style="flex:1"><div class="bl" style="margin-bottom:5px"><span>${esc(p.name)}</span><span>${p.clicks} 次</span></div><div class="bar orange"><i style="width:${(p.clicks / maxProd * 100).toFixed(1)}%"></i></div></div>
        </div>`).join("")
          : emptyPanel("暂无商品点击", "进入商品详情或在列表点击商品后，这里会按真实点击次数排行。")}
      </div>
      <div class="panel"><h3>点击热区分析 <span class="sub">页面元素真实点击次数</span></h3>
        ${d.heat.length ? d.heat.map(h => `<div class="bar-row"><div class="bl"><span>${esc(h.name)}</span><span>${h.value} 次</span></div><div class="bar"><i style="width:${(h.value / maxHeat * 100).toFixed(1)}%"></i></div></div>`).join("")
          : emptyPanel("暂无热区数据", "点击“加入购物车 / 提交订单”等按钮后，这里会统计各元素的真实点击次数。")}
      </div>
    </div>

    <div class="dash-grid">
      <div class="panel"><h3>页面浏览排行 <span class="sub">本机真实 PV</span></h3>
        ${d.pages.length ? `<table class="data-table"><thead><tr><th>页面</th><th>浏览次数 PV</th></tr></thead><tbody>${d.pages.map(p => `<tr><td>${esc(p.page)}</td><td>${p.pv}</td></tr>`).join("")}</tbody></table>`
          : emptyPanel("暂无页面浏览记录", "浏览几个页面后，这里会按访问次数排行。")}
      </div>
      <div class="panel"><h3>实时访问日志 <span class="sub">本机最近 20 条真实访问</span></h3>
        ${d.logs.length ? `<div class="log-list">${d.logs.slice(0, 20).map(l => `<div class="log-item">
          <span class="time">${LXTracker.fmtTime(l.time)}</span>
          <div class="body"><b>${esc(l.title || l.page)}</b> <span class="badge-src">${esc(l.source)}</span> <span class="badge-dev">${esc(l.device)}</span>
          <div class="meta"><span class="ip">${l.ip ? esc(l.ip) : "IP查询中"}</span> · ${esc(l.region)} · ${esc(l.isp || "运营商未知")} · 停留${l.stay}s · 本机</div></div></div>`).join("")}</div>`
          : emptyPanel("暂无访问日志", "刷新或浏览页面后，这里会实时记录每次访问。")}
      </div>
    </div>`;
  }

  function bindStats() {
    const btn = $("#ipRetry");
    if (btn) btn.onclick = async () => {
      btn.disabled = true;
      btn.textContent = "查询中…";
      await LXTracker.locateIp(true); // applyIp 会在统计页自动刷新
    };
  }

  /* ============================================================
   * 页面：功能一览（供老师查看）
   * ============================================================ */
  function pageFeatures() {
    const feats = [
      { e: "🛒", t: "商品展示与检索", d: "六大品类、18 个商品，真实商品图、评分、销量、库存、标签；支持关键词搜索、分类筛选、销量/价格/评分排序。", u: ["首页轮播与秒杀", "分类/搜索/排序", "商品详情与评价"] },
      { e: "🧺", t: "购物车与下单", d: "数量增减、勾选结算、删除、满减与优惠券、运费计算、收货地址、模拟支付、生成订单。", u: ["购物车本地持久化", "优惠券/满59免邮", "模拟下单流程"] },
      { e: "📦", t: "订单与收藏", d: "订单状态流转（待发货→确认收货→已完成，可取消订单）、按状态筛选、再次购买；商品收藏、最近浏览记录。", u: ["订单状态筛选/取消", "确认收货/再次购买", "收藏夹与浏览历史"] },
      { e: "👤", t: "用户体系（纯前端本地账号）", d: "注册账号保存在本机并校验手机号唯一与密码，登录/退出/切换账号，个人中心含订单概览与收货地址管理；未登录可游客下单并引导登录，另设一键体验账号。", u: ["注册/登录/密码校验", "个人中心与地址簿", "游客下单与登录回跳"] },
      { e: "📊", t: "站长数据分析（真实采集 + 百度统计）", d: "LX-Tracker 记录本机真实 PV/UV、点击/CTR、热区、停留、设备、来源与实时日志；当前访客 IP 与归属地由免费接口实时查询，无数据显示空态、不使用模拟数字；已接入百度统计，统计页可一键进入百度后台查看全网流量。", u: ["真实点击/热区/停留", "当前 IP 归属地查询", "百度统计全网分析"] },
      { e: "📱", t: "响应式与交互", d: "适配电脑、平板、手机；轮播、倒计时、Toast、弹窗、选项卡、空状态等完整反馈。", u: ["移动端适配", "动效与反馈", "真实超市视觉"] }
    ];
    return `
    <section class="feat-hero">
      <h1>📋 “邻里优选”功能一览</h1>
      <p>本页供指导老师快速了解网站已实现的功能与技术方案。项目为虚拟本地线上超市：无真实运营、无真实支付、不部署数据库，使用免费静态托管与免费二级域名；站长统计全部为真实采集数据（本机访问行为 + 免费接口实时查询当前 IP 归属地），并已接入百度统计获取全网访客数据，统计页可一键进入百度统计后台。</p>
      <div class="badges"><span>HTML5 + CSS3 + 原生 JS</span><span>localStorage 模拟数据库</span><span>GitHub Pages 免费托管</span><span>LX-Tracker 站长统计</span><span>响应式 / 多页面跳转</span></div>
      <a class="btn" href="features-overview.pdf" target="_blank" download="邻里优选-功能一览.pdf" style="background:#fff;color:var(--green-d);margin-top:16px;font-weight:700">⬇ 下载功能一览 PDF（供老师查阅）</a>
    </section>

    <div class="flow">
      <span class="step">浏览首页/分类</span><span class="arrow">→</span>
      <span class="step">搜索/筛选商品</span><span class="arrow">→</span>
      <span class="step">查看详情/评价</span><span class="arrow">→</span>
      <span class="step">加入购物车</span><span class="arrow">→</span>
      <span class="step">填地址/用券结算</span><span class="arrow">→</span>
      <span class="step">生成订单/确认收货</span><span class="arrow">→</span>
      <span class="step">站长看板分析</span>
    </div>

    <div class="feat-grid">
      ${feats.map(f => `<div class="feat-card"><div class="fi">${f.e}</div><h3>${f.t}</h3><p>${f.d}</p><ul>${f.u.map(x => `<li>${x}</li>`).join("")}</ul></div>`).join("")}
    </div>

    <div class="feat-table-wrap">
      <h2>一、功能清单对照表</h2>
      <table class="data-table">
        <thead><tr><th>模块</th><th>功能点</th><th>实现方式</th><th>状态</th></tr></thead>
        <tbody>
          <tr><td>网站策划</td><td>市场分析、网站定位、用户与功能规划</td><td>报告第1章 + 本页说明</td><td class="status-ok">✔ 已完成</td></tr>
          <tr><td>首页</td><td>轮播 Banner、分类金刚区、限时秒杀、热销/推荐</td><td>index.html + 数据驱动渲染</td><td class="status-ok">✔ 已完成</td></tr>
          <tr><td>商品中心</td><td>分类、关键词搜索、多维排序、商品详情、评价、相关推荐</td><td>category.html / detail.html</td><td class="status-ok">✔ 已完成</td></tr>
          <tr><td>购物车</td><td>增减/删除/勾选、金额与运费、优惠券、本地持久化</td><td>cart.html + store.js</td><td class="status-ok">✔ 已完成</td></tr>
          <tr><td>交易模拟</td><td>收货地址、结算、模拟支付、生成订单、确认收货、再次购买</td><td>checkout.html / orders.html</td><td class="status-ok">✔ 已完成</td></tr>
          <tr><td>用户中心</td><td>本地账号注册/登录/密码校验/退出切换、个人中心、收货地址管理、收藏、浏览历史</td><td>login/register/favorites.html</td><td class="status-ok">✔ 已完成</td></tr>
          <tr><td>互动</td><td>意见留言、关于我们、联系我们</td><td>contact.html / about.html</td><td class="status-ok">✔ 已完成</td></tr>
          <tr><td>站长统计</td><td>真实 PV/UV、当前公网 IP 与归属地、来源、设备、点击热区、停留、实时日志、7日趋势（无样本显示空态）；已接入百度统计后台</td><td>stats.html + tracker.js（真实采集 + 免费 IP 接口 + 百度统计 hm.js）</td><td class="status-ok">✔ 已完成</td></tr>
          <tr><td>推广分析</td><td>UTM 推广链接渠道追踪、真实来源占比；微信/地推/搜索等推广策略分析（报告第3章）</td><td>站长看板 + 报告第3章</td><td class="status-ok">✔ 已完成</td></tr>
          <tr><td>部署上线</td><td>GitHub 仓库 + GitHub Pages 免费二级域名</td><td>GitHub Pages</td><td class="status-ok">✔ 已完成</td></tr>
          <tr><td>数据库/真实支付</td><td>—</td><td>按任务要求不部署数据库、不接真实支付，以本地存储模拟</td><td>— 按要求省略</td></tr>
        </tbody>
      </table>
    </div>

    <div class="feat-table-wrap">
      <h2>二、技术架构与目录结构</h2>
      <div class="arch">
        <div class="node"><div class="e">🖥️</div><b>前端展示层</b><span>HTML5 / CSS3 / 原生 JS</span></div>
        <div class="node"><div class="e">💾</div><b>数据模拟层</b><span>data.js + localStorage</span></div>
        <div class="node"><div class="e">📈</div><b>统计分析层</b><span>LX-Tracker + 百度统计</span></div>
        <div class="node"><div class="e">☁️</div><b>托管部署层</b><span>GitHub Pages 免费域名</span></div>
      </div>
      <div class="code-block">supermaret/
├── index.html        首页（轮播/秒杀/推荐）
├── category.html     商品列表（分类/搜索/排序）
├── detail.html       商品详情（评价/参数/推荐）
├── cart.html         购物车
├── checkout.html     结算下单（地址/优惠券/模拟支付）
├── orders.html       我的订单
├── favorites.html    收藏与浏览历史
├── login.html / register.html   登录 / 注册
├── about.html / contact.html   关于 / 留言
├── stats.html        站长数据分析看板
├── features.html     功能一览（本页）
└── assets/
    ├── style.css     全局样式（响应式）
    ├── data.js       商品/轮播/优惠券等静态数据
    ├── store.js      购物车/订单/收藏/用户本地状态
    ├── tracker.js    站长真实统计模块（IP查询，已接入百度统计，51LA预留）
    └── images/       真实商品与横幅图片</div>
    </div>

    <div class="feat-table-wrap">
      <h2>三、站长统计工具说明（重点）</h2>
      <p style="color:#4b5563;line-height:2">本项目在<b>无后端、无数据库</b>的条件下，使用自研前端模块 <b>LX-Tracker</b> 做<b>真实数据采集</b>，看板不包含任何模拟数字：本机访问的 PV/UV、商品与按钮点击、曝光、停留、设备、来源（referrer/UTM）、页面浏览与实时日志均如实记录；当前访客的公网 IP、归属地与运营商通过免费接口 <b>ipip.net / ipwho.is / ip.sb</b>（国内优先，含太平洋网络 JSONP 兜底）由浏览器实时查询（仅查询当前访客，不经过本网站服务器）。没有真实样本的维度（如其他访客的地域分布、全网来源占比、历史趋势、热力图）一律显示空状态，不编造数据。</p>
      <p style="color:#4b5563;line-height:2">为获得<b>所有访客</b>的真实 IP 地域、来源、热力图与实时访客等跨设备汇总数据，本站已接入国内免费站长工具 <b>百度统计</b>（后台：tongji.baidu.com），各页面自动加载其官方统计脚本；在“站长统计”页可一键进入百度统计后台。51LA 作为备选，配置位已预留。</p>
      <table class="data-table" style="margin-top:10px">
        <thead><tr><th>工具</th><th>特点</th><th>本站状态 / 接入方式</th></tr></thead>
        <tbody>
          <tr><td><b>百度统计</b><br>tongji.baidu.com</td><td>国内免费、支持 IP 地域/来源/热力图/实时访客，适合课程报告</td><td class="status-ok">✔ 已接入，站点 ID <code>44dc2f91465dbeb0c11f856291cb07aa</code></td></tr>
          <tr><td><b>51LA</b><br>www.51.la</td><td>免费、界面友好，含来源、地域、热图与自定义事件</td><td>备选预留：创建站点后把 ID 填入 tracker.js 的 <code>laId</code></td></tr>
        </tbody>
      </table>
      <div class="code-block" style="margin-top:14px">// assets/tracker.js
window.LX_TRACKER_CONFIG = {
  baiduId: "44dc2f91465dbeb0c11f856291cb07aa", // 已填入百度统计站点 ID
  laId: "",                                     // 51LA 站点 ID（可选）
  siteName: "邻里优选"
};</div>
    </div>

    <div class="feat-table-wrap">
      <h2>四、演示账号与快速体验路径</h2>
      <p style="color:#4b5563;line-height:2">🔑 账号说明：可在“注册”页创建本机账号（手机号+密码，保存在浏览器）；已注册账号登录需校验密码。演示时也可直接点“<b>一键体验演示账号</b>”，或在登录页输入任意未注册账号后选择“先用体验账号进入”，无需真实手机号。<br>
      🛒 推荐路径：首页 → 分类/搜索 → 商品详情 → 加入购物车 → 购物车勾选/用券 → 结算（填地址）→ 提交订单 → 我的订单确认收货/取消订单 → 站长统计查看看板与百度统计后台。<br>
      🌐 在线访问：GitHub Pages 地址（开启后）<code>https://zhaosongyan-hub121.github.io/supermarket/</code>；源码仓库 <code>https://github.com/zhaosongyan-hub121/supermarket</code>。</p>
    </div>`;
  }

  /* ============================================================
   * 启动：渲染当前页 + 统计
   * ============================================================ */
  let impObserver = null;
  /* 列表商品卡真实曝光：卡片进入视口约 45% 时记录一次，每次重渲染重新观察，节点级去重 */
  function bindImpressions() {
    if (!("IntersectionObserver" in window) || !window.LXTracker) return;
    if (impObserver) impObserver.disconnect();
    const cards = $$(".goods-card");
    if (!cards.length) return;
    impObserver = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const idEl = en.target.querySelector("[data-id]");
        const id = idEl ? Number(idEl.dataset.id) : NaN;
        if (id) LXTracker.productImpression(id);
        impObserver.unobserve(en.target);
      });
    }, { threshold: 0.45 });
    cards.forEach(c => impObserver.observe(c));
  }

  function render(keepScroll) {
    const map = {
      home: pageHome, category: pageCategory, detail: pageDetail, cart: pageCart,
      checkout: pageCheckout, orders: pageOrders, favorites: pageFavorites,
      login: pageLogin, register: pageRegister, about: pageAbout, contact: pageContact,
      stats: pageStats, features: pageFeatures
    };
    const fn = map[PAGE] || pageHome;
    renderShell(fn());
    const bindMap = { home: bindHome, detail: bindDetail, cart: bindCart, checkout: bindCheckout, login: bindLogin, register: bindRegister, contact: bindContact, stats: bindStats };
    if (bindMap[PAGE]) bindMap[PAGE]();
    bindImpressions();
    if (!keepScroll) window.scrollTo(0, 0);
  }
  window.LXRender = render;
  document.addEventListener("DOMContentLoaded", () => {
    /* 仅在整页加载时记录一次 PV，避免局部重渲染重复计数 */
    if (window.LXTracker) {
      LXTracker.pageView(location.pathname.split("/").pop() || "index.html", PAGE_TITLE[PAGE]);
      LXTracker.loadRealTracker();
    }
    render();
  });
})();
