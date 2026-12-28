/* ============================================================
 * 邻里优选 · 本地状态仓库（localStorage 模拟数据库）
 * 不连接任何后端，刷新后数据保留在当前浏览器
 * ============================================================ */
(function () {
  const KEYS = {
    cart:"lx_cart", fav:"lx_fav", addr:"lx_addr", orders:"lx_orders",
    user:"lx_user", users:"lx_users", history:"lx_history", msgs:"lx_msgs", coupons:"lx_coupons",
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
    useCoupon(id) {
      const list = this.getCoupons().filter(x => x !== id);
      this.write(KEYS.coupons, list);
    },

    /* ---------- 用户（纯本地账号，无数据库；仅存当前浏览器） ---------- */
    getUser() { return this.read(KEYS.user, null); },
    getUsers() { return this.read(KEYS.users, []); },
    findUser(account) {
      const a = String(account || "").trim();
      if (!a) return null;
      return this.getUsers().find(u => u.phone === a || u.name === a) || null;
    },
    /* 注册：校验手机号/用户名唯一，成功后写入本地用户表并发放新人券 */
    register({ name, phone, pwd }) {
      const users = this.getUsers();
      if (users.some(u => u.phone === phone)) return { ok: false, msg: "该手机号已注册，请直接登录" };
      if (users.some(u => u.name === name)) return { ok: false, msg: "该用户名已被占用，换一个吧" };
      const u = { name, phone, pwd, createdAt: new Date().toLocaleString("zh-CN", { hour12: false }) };
      users.push(u);
      this.write(KEYS.users, users);
      this.receiveCoupon("c5");
      return { ok: true, user: u };
    },
    /* 登录：已注册账号校验密码；未注册返回 not_registered，由界面引导注册或体验登录 */
    loginAccount(account, pwd) {
      const u = this.findUser(account);
      if (!u) return { ok: false, code: "not_registered" };
      if (u.pwd !== pwd) return { ok: false, code: "bad_pwd", msg: "密码不正确，请重试；或使用“一键体验演示账号”" };
      this.login({ name: u.name, phone: u.phone, registered: true, createdAt: u.createdAt });
      return { ok: true, user: u };
    },
    /* 一键体验 / 游客登录：不校验密码，仅建立本地登录态 */
    loginGuest(name) { this.login({ name: name || "体验用户", demo: true }); },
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
    cancelOrder(no) {
      const list = this.getOrders();
      const o = list.find(x => x.no === no);
      if (o && o.status === "待发货") { o.status = "已取消"; this.write(KEYS.orders, list); return true; }
      return false;
    },

    /* ---------- 留言 ---------- */
    getMsgs() { return this.read(KEYS.msgs, []); },
    addMsg(m) { const list = this.getMsgs(); list.unshift(m); this.write(KEYS.msgs, list); }
  };

  window.Store = Store;
})();
