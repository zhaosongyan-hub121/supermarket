/* ===== 邻里优选 · 公共脚本（静态模拟，不部署数据库） ===== */
(function () {
  const store = {
    read(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------- 购物车（本地模拟） ---------- */
  const CART_KEY = "lx_cart";
  function getCart() { return store.read(CART_KEY, {}); }
  function saveCart(cart) { store.write(CART_KEY, cart); updateCartBadge(); }
  function addCart(id, qty) {
    const cart = getCart();
    cart[id] = (cart[id] || 0) + (qty || 1);
    saveCart(cart);
  }
  function setQty(id, qty) {
    const cart = getCart();
    if (qty <= 0) delete cart[id]; else cart[id] = qty;
    saveCart(cart);
  }
  function cartCount() {
    return Object.values(getCart()).reduce((a, b) => a + b, 0);
  }
  function updateCartBadge() {
    document.querySelectorAll(".cart-badge").forEach(b => b.textContent = cartCount());
  }

  /* ---------- 访客 / 点击率统计模拟（本地计数 + 模拟基线） ---------- */
  function bumpPV(page) {
    const pv = store.read("lx_pv", 0) + 1;
    store.write("lx_pv", pv);
    const pages = store.read("lx_page_pv", {});
    pages[page] = (pages[page] || 0) + 1;
    store.write("lx_page_pv", pages);
  }
  function bumpUV() {
    if (!store.read("lx_visited", false)) {
      store.write("lx_visited", true);
      store.write("lx_uv", store.read("lx_uv", 0) + 1);
    }
  }
  function recordProductView(id) {
    const views = store.read("lx_views", {});
    views[id] = (views[id] || 0) + 1;
    store.write("lx_views", views);
  }
  function recordProductClick(id) {
    const clicks = store.read("lx_clicks", {});
    clicks[id] = (clicks[id] || 0) + 1;
    store.write("lx_clicks", clicks);
  }
  function recordBtnClick(key) {
    const clicks = store.read("lx_btn", {});
    clicks[key] = (clicks[key] || 0) + 1;
    store.write("lx_btn", clicks);
  }

  /* 模拟近 7 日运营基线（确定性伪随机，便于分析展示） */
  function baseline7() {
    const seed = [31, 42, 28, 39, 45, 36, 33];
    return seed.map((uv, i) => ({
      day: "第" + (i + 1) + "天",
      uv,
      pv: Math.round(uv * (1.9 + (i % 3) * 0.2)),
      clicks: Math.round(uv * (0.32 + (i % 2) * 0.06))
    }));
  }
  const SOURCES = [
    { name: "微信社群", share: 0.34 },
    { name: "线下地推", share: 0.24 },
    { name: "搜索引擎", share: 0.18 },
    { name: "朋友圈分享", share: 0.14 },
    { name: "直接访问", share: 0.10 }
  ];

  /* ---------- 渲染辅助 ---------- */
  function fmt(n) { return Number(n).toFixed(2); }
  function byId(id) { return PRODUCTS.find(p => p.id === Number(id)); }

  function goodsCardHTML(p) {
    recordProductView(p.id);
    return `
    <div class="goods-card" data-id="${p.id}">
      <a class="goods-thumb" href="detail.html?id=${p.id}" onclick="LX.productClick(${p.id})">${p.emoji}</a>
      <div class="goods-body">
        <a class="goods-name" href="detail.html?id=${p.id}" onclick="LX.productClick(${p.id})">${p.name}</a>
        <div class="goods-desc">${p.desc}</div>
        <div class="goods-tags">${p.tags.map(t => `<em>${t}</em>`).join("")}</div>
        <div class="goods-price"><span class="now">¥${fmt(p.price)}</span><span class="old">¥${fmt(p.oldPrice)}</span></div>
        <div class="goods-ops">
          <button class="btn sm" onclick="LX.addCart(${p.id},1);LX.btnClick('add_cart')">加入购物车</button>
          <a class="btn sm ghost" href="detail.html?id=${p.id}" onclick="LX.productClick(${p.id})">详情</a>
        </div>
      </div>
    </div>`;
  }

  function renderGoods(el, list) {
    if (!el) return;
    if (!list.length) { el.innerHTML = `<div class="empty"><div class="emoji">🔍</div><p>没有找到相关商品</p></div>`; return; }
    el.innerHTML = list.map(goodsCardHTML).join("");
  }

  /* ---------- 搜索 ---------- */
  function bindSearch(form, input) {
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const kw = (input.value || "").trim();
      location.href = "category.html" + (kw ? "?kw=" + encodeURIComponent(kw) : "");
    });
  }

  window.LX = {
    getCart, addCart, setQty, cartCount, saveCart,
    bumpPV, bumpUV, recordProductView, recordProductClick, recordBtnClick,
    baseline7, SOURCES, byId, fmt, renderGoods, bindSearch, updateCartBadge
  };

  document.addEventListener("DOMContentLoaded", function () {
    const page = location.pathname.split("/").pop() || "index.html";
    bumpUV(); bumpPV(page); updateCartBadge();
  });
})();
