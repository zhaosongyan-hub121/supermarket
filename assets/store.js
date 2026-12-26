/* ============================================================
 * 邻里优选 · 本地状态仓库（localStorage 模拟数据库）
 * 不连接任何后端，刷新后数据保留在当前浏览器
 * ============================================================ */
(function () {
  const KEYS = {
    cart:"lx_cart", fav:"lx_fav", addr:"lx_addr", orders:"lx_orders",
    user:"lx_user", history:"lx_history", msgs:"lx_msgs", coupons:"lx_coupons",
    invited:"lx_invited"
  };

  const Store = {
    read(k, d) {
      try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); }
      catch (e) { return d; }
    },
    write(k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
      window.dispatchEvent(new CustomEvent("lx-change", { detail: { key: k } }));
    },

    /* ---------- 购物车 ---------- */
    getCart() { return this.read(KEYS.cart, {}); },
    saveCart(c) { this.write(KEYS.cart, c); },
    addCart(id, qty) {
      const c = this.getCart();
      c[id] = Math.min(99, (c[id] || 0) + (qty || 1));
      this.saveCart(c);
    },
    setQty(id, qty) {
      const c = this.getCart();
      if (qty <= 0) delete c[id]; else c[id] = Math.min(99, qty);
      this.saveCart(c);
    },
    removeCart(id) { const c = this.getCart(); delete c[id]; this.saveCart(c); },
    clearCart(ids) {
      const c = this.getCart();
      (ids || Object.keys(c)).forEach(id => delete c[id]);
      this.saveCart(c);
    },
    cartCount() { return Object.values(this.getCart()).reduce((a, b) => a + b, 0); },
    cartItems() {
      const c = this.getCart();
      return Object.keys(c).map(id => {
        const p = (window.PRODUCTS || []).find(x => x.id === Number(id));
        return p ? { ...p, qty: c[id] } : null;
      }).filter(Boolean);
    },
    cartTotal() { return this.cartItems().reduce((s, p) => s + p.price * p.qty, 0); },

    /* ---------- 收藏 ---------- */
    getFav() { return this.read(KEYS.fav, []); },
    isFav(id) { return this.getFav().includes(Number(id)); },
    toggleFav(id) {
      let f = this.getFav(); id = Number(id);
      if (f.includes(id)) f = f.filter(x => x !== id); else f.unshift(id);
      this.write(KEYS.fav, f);
      return f.includes(id);
    },

    /* ---------- 浏览历史 ---------- */
    addHistory(id) {
      let h = this.read(KEYS.history, []);
      id = Number(id);
      h = [id, ...h.filter(x => x !== id)].slice(0, 12);
      this.write(KEYS.history, h);
    },
    getHistory() { return this.read(KEYS.history, []); },

    /* ---------- 收货地址 ---------- */
    getAddr() { return this.read(KEYS.addr, null); },
    saveAddr(a) { this.write(KEYS.addr, a); },

    /* ---------- 优惠券 ---------- */
    getCoupons() { return this.read(KEYS.coupons, ["c5","c59","c99"]); },
    receiveCoupon(id) {
      const list = this.getCoupons();
      if (!list.includes(id)) { list.push(id); this.write(KEYS.coupons, list); return true; }
      return false;
    },

    /* ---------- 用户 ---------- */
    getUser() { return this.read(KEYS.user, null); },
    login(u) { this.write(KEYS.user, u); },
    logout() { localStorage.removeItem(KEYS.user); window.dispatchEvent(new CustomEvent("lx-change")); },

    /* ---------- 订单 ---------- */
    getOrders() { return this.read(KEYS.orders, []); },
    createOrder(order) {
      const list = this.getOrders();
      list.unshift(order);
      this.write(KEYS.orders, list);
      return order;
    },
    updateOrderStatus(no, status) {
      const list = this.getOrders();
      const o = list.find(x => x.no === no);
      if (o) { o.status = status; this.write(KEYS.orders, list); }
    },

    /* ---------- 留言 ---------- */
    getMsgs() { return this.read(KEYS.msgs, []); },
    addMsg(m) { const list = this.getMsgs(); list.unshift(m); this.write(KEYS.msgs, list); }
  };

  window.Store = Store;
})();
