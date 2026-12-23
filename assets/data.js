/* 邻里优选 · 本地静态模拟商品数据（不部署数据库，数据内联在前端） */
window.PRODUCTS = [
  { id: 1,  cat: "新鲜果蔬", emoji: "🍎", name: "烟台红富士苹果 500g", price: 6.8,  oldPrice: 9.9,  sales: 326, desc: "脆甜多汁，当日新鲜到店，社区直供，一斤装。", tags: ["当日鲜", "免洗即食"] },
  { id: 2,  cat: "新鲜果蔬", emoji: "🥬", name: "本地时令青菜 300g",   price: 3.5,  oldPrice: 5.0,  sales: 218, desc: "基地直采，叶子鲜嫩，清炒蒜蓉皆宜。", tags: ["本地菜"] },
  { id: 3,  cat: "新鲜果蔬", emoji: "🍌", name: "进口香蕉 1kg",        price: 9.9,  oldPrice: 12.9, sales: 187, desc: "自然熟度，软糯香甜，整把称重。", tags: ["整把"] },
  { id: 4,  cat: "肉禽蛋品", emoji: "🥩", name: "猪前腿肉 500g",        price: 18.8, oldPrice: 22.8, sales: 154, desc: "冷鲜分割，肥瘦相间，适合红烧小炒。", tags: ["冷鲜"] },
  { id: 5,  cat: "肉禽蛋品", emoji: "🍗", name: "三黄鸡整只 约1kg",     price: 25.9, oldPrice: 31.0, sales: 96,  desc: "散养风味，肉质紧实，炖汤焖烧均可。", tags: ["整只"] },
  { id: 6,  cat: "肉禽蛋品", emoji: "🥚", name: "土鸡蛋 30枚装",        price: 21.5, oldPrice: 26.0, sales: 243, desc: "农家散养，蛋黄金黄，破损包赔。", tags: ["30枚"] },
  { id: 7,  cat: "乳品烘焙", emoji: "🥛", name: "鲜牛奶 950ml",        price: 12.9, oldPrice: 15.9, sales: 176, desc: "巴氏杀菌，冷藏配送，早餐优选。", tags: ["冷藏"] },
  { id: 8,  cat: "乳品烘焙", emoji: "🍞", name: "全麦吐司面包 400g",    price: 10.8, oldPrice: 13.5, sales: 132, desc: "粗粮全麦，口感松软，当天烘焙。", tags: ["当日烘焙"] },
  { id: 9,  cat: "乳品烘焙", emoji: "🧀", name: "原味酸奶 12杯装",      price: 19.9, oldPrice: 23.9, sales: 141, desc: "低温发酵，酸甜适口，家庭分享装。", tags: ["12杯"] },
  { id: 10, cat: "休闲零食", emoji: "🍪", name: "曲奇饼干礼盒 500g",     price: 16.8, oldPrice: 21.8, sales: 118, desc: "奶香浓郁，独立小包，办公室解馋。", tags: ["礼盒"] },
  { id: 11, cat: "休闲零食", emoji: "🥜", name: "每日坚果混合装 30袋", price: 39.9, oldPrice: 49.9, sales: 89,  desc: "七种坚果果干，每日一袋，均衡营养。", tags: ["30袋"] },
  { id: 12, cat: "休闲零食", emoji: "🍟", name: "原味薯片大包 135g",    price: 6.5,  oldPrice: 8.5,  sales: 205, desc: "薄脆切片，经典原味，追剧常备。", tags: ["大包"] },
  { id: 13, cat: "粮油调味", emoji: "🌾", name: "东北大米 5kg",         price: 32.9, oldPrice: 39.9, sales: 167, desc: "当季新米，粒粒饱满，煮粥煮饭皆宜。", tags: ["5kg"] },
  { id: 14, cat: "粮油调味", emoji: "🍯", name: "压榨菜籽油 1.8L",     price: 28.8, oldPrice: 34.0, sales: 74,  desc: "物理压榨，油烟清淡，桶装家庭装。", tags: ["桶装"] },
  { id: 15, cat: "粮油调味", emoji: "🧂", name: "精制食用盐 400g×4包", price: 9.9,  oldPrice: 12.0, sales: 158, desc: "加碘精制，多包组合，日常调味。", tags: ["组合装"] },
  { id: 16, cat: "日用百货", emoji: "🧻", name: "抽纸 24包整箱",       price: 29.9, oldPrice: 39.9, sales: 134, desc: "柔韧吸水，家用整箱，母婴可用。", tags: ["整箱"] },
  { id: 17, cat: "日用百货", emoji: "🧴", name: "洗衣液 3kg瓶装",      price: 24.9, oldPrice: 29.9, sales: 121, desc: "深层去渍，温和不伤手，瓶装易存。", tags: ["瓶装"] },
  { id: 18, cat: "日用百货", emoji: "🧼", name: "抑菌香皂 8块装",       price: 13.5, oldPrice: 17.5, sales: 98,  desc: "清新香型，洗脸洗手沐浴多用。", tags: ["8块"] }
];

window.CATEGORIES = ["全部", "新鲜果蔬", "肉禽蛋品", "乳品烘焙", "休闲零食", "粮油调味", "日用百货"];
