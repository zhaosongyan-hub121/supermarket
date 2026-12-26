/* ============================================================
 * 邻里优选 · 静态模拟数据层（不部署数据库，数据内联在前端）
 * 商品图片为真实拍摄/素材图，存放于 assets/images/
 * ============================================================ */

/* 商品：id / 分类 / 名称 / 价格 / 划线价 / 销量 / 库存 / 评分 / 图片 / 描述 / 标签 */
window.PRODUCTS = [
  { id:1,  cat:"新鲜果蔬", emoji:"🍎", name:"烟台红富士苹果 500g", price:6.8,  oldPrice:9.9,  sales:326, stock:120, rating:4.9, img:"assets/images/p1.jpg", desc:"脆甜多汁，当日新鲜到店，社区直供，一斤装。果径 80mm 以上，糖度高、水分足。", tags:["当日鲜","免洗即食","热销"] },
  { id:2,  cat:"新鲜果蔬", emoji:"🥬", name:"本地时令青菜 300g",   price:3.5,  oldPrice:5.0,  sales:218, stock:200, rating:4.7, img:"assets/images/p2.jpg", desc:"基地直采，叶子鲜嫩，清炒蒜蓉皆宜。清晨采摘、当日配送，保留田间新鲜。", tags:["本地菜","当日采摘"] },
  { id:3,  cat:"新鲜果蔬", emoji:"🍌", name:"进口香蕉 1kg",        price:9.9,  oldPrice:12.9, sales:187, stock:80,  rating:4.6, img:"assets/images/p3.jpg", desc:"自然熟度，软糯香甜，整把称重。果肉细腻无硬心，适合老人小孩。", tags:["整把","自然熟"] },
  { id:4,  cat:"肉禽蛋品", emoji:"🥩", name:"猪前腿肉 500g",       price:18.8, oldPrice:22.8, sales:154, stock:60,  rating:4.8, img:"assets/images/p4.jpg", desc:"冷鲜分割，肥瘦相间，适合红烧小炒。0-4℃ 冷链锁鲜，检疫合格。", tags:["冷鲜","检疫合格"] },
  { id:5,  cat:"肉禽蛋品", emoji:"🍗", name:"三黄鸡整只 约1kg",     price:25.9, oldPrice:31.0, sales:96,  stock:40,  rating:4.7, img:"assets/images/p5.jpg", desc:"散养风味，肉质紧实，炖汤焖烧均可。净膛处理，冷藏配送。", tags:["整只","散养风味"] },
  { id:6,  cat:"肉禽蛋品", emoji:"🥚", name:"土鸡蛋 30枚装",        price:21.5, oldPrice:26.0, sales:243, stock:150, rating:4.9, img:"assets/images/p6.jpg", desc:"农家散养，蛋黄金黄，破损包赔。谷物喂养，新鲜日期直发。", tags:["30枚","破损包赔"] },
  { id:7,  cat:"乳品烘焙", emoji:"🥛", name:"鲜牛奶 950ml",        price:12.9, oldPrice:15.9, sales:176, stock:90,  rating:4.8, img:"assets/images/p7.jpg", desc:"巴氏杀菌，冷藏配送，早餐优选。醇香浓郁，需 2-6℃ 冷藏保存。", tags:["冷藏","巴氏杀菌"] },
  { id:8,  cat:"乳品烘焙", emoji:"🍞", name:"全麦吐司面包 400g",    price:10.8, oldPrice:13.5, sales:132, stock:70,  rating:4.6, img:"assets/images/p8.jpg", desc:"粗粮全麦，口感松软，当天烘焙。无添加防腐剂，早餐代餐两相宜。", tags:["当日烘焙","全麦"] },
  { id:9,  cat:"乳品烘焙", emoji:"🧀", name:"原味酸奶 12杯装",      price:19.9, oldPrice:23.9, sales:141, stock:85,  rating:4.7, img:"assets/images/p9.jpg", desc:"低温发酵，酸甜适口，家庭分享装。生牛乳发酵，益生菌丰富。", tags:["12杯","低温发酵"] },
  { id:10, cat:"休闲零食", emoji:"🍪", name:"曲奇饼干礼盒 500g",     price:16.8, oldPrice:21.8, sales:118, stock:65,  rating:4.5, img:"assets/images/p10.jpg", desc:"奶香浓郁，独立小包，办公室解馋。礼盒装，走亲访友也合适。", tags:["礼盒","独立小包"] },
  { id:11, cat:"休闲零食", emoji:"🥜", name:"每日坚果混合装 30袋", price:39.9, oldPrice:49.9, sales:89,  stock:110, rating:4.8, img:"assets/images/p11.jpg", desc:"七种坚果果干，每日一袋，均衡营养。独立锁鲜包装，便携不潮。", tags:["30袋","七种混合"] },
  { id:12, cat:"休闲零食", emoji:"🍟", name:"原味薯片大包 135g",    price:6.5,  oldPrice:8.5,  sales:205, stock:160, rating:4.4, img:"assets/images/p12.jpg", desc:"薄脆切片，经典原味，追剧常备。鲜切马铃薯，香脆可口。", tags:["大包","经典原味"] },
  { id:13, cat:"粮油调味", emoji:"🌾", name:"东北大米 5kg",         price:32.9, oldPrice:39.9, sales:167, stock:200, rating:4.9, img:"assets/images/p13.jpg", desc:"当季新米，粒粒饱满，煮粥煮饭皆宜。黑土地种植，米香浓郁。", tags:["5kg","当季新米"] },
  { id:14, cat:"粮油调味", emoji:"🍯", name:"压榨菜籽油 1.8L",     price:28.8, oldPrice:34.0, sales:74,  stock:75,  rating:4.6, img:"assets/images/p14.jpg", desc:"物理压榨，油烟清淡，桶装家庭装。非转基因原料，色泽清亮。", tags:["桶装","物理压榨"] },
  { id:15, cat:"粮油调味", emoji:"🧂", name:"精制食用盐 400g×4包", price:9.9,  oldPrice:12.0, sales:158, stock:300, rating:4.7, img:"assets/images/p15.jpg", desc:"加碘精制，多包组合，日常调味。颗粒均匀，易溶解。", tags:["组合装","加碘"] },
  { id:16, cat:"日用百货", emoji:"🧻", name:"抽纸 24包整箱",       price:29.9, oldPrice:39.9, sales:134, stock:180, rating:4.8, img:"assets/images/p16.jpg", desc:"柔韧吸水，家用整箱，母婴可用。原生木浆，四层加厚。", tags:["整箱","母婴可用"] },
  { id:17, cat:"日用百货", emoji:"🧴", name:"洗衣液 3kg瓶装",      price:24.9, oldPrice:29.9, sales:121, stock:95,  rating:4.7, img:"assets/images/p17.jpg", desc:"深层去渍，温和不伤手，瓶装易存。低泡易漂，淡雅留香。", tags:["瓶装","深层去渍"] },
  { id:18, cat:"日用百货", emoji:"🧼", name:"抑菌香皂 8块装",       price:13.5, oldPrice:17.5, sales:98,  stock:140, rating:4.5, img:"assets/images/p18.jpg", desc:"清新香型，洗脸洗手沐浴多用。温和洁净，全家适用。", tags:["8块","抑菌"] }
];

window.CATEGORIES = ["全部","新鲜果蔬","肉禽蛋品","乳品烘焙","休闲零食","粮油调味","日用百货"];
window.CAT_EMOJI = {"新鲜果蔬":"🥬","肉禽蛋品":"🍗","乳品烘焙":"🥛","休闲零食":"🍪","粮油调味":"🌾","日用百货":"🧻"};
window.CAT_BANNER = {
  "新鲜果蔬":"当日直采 · 新鲜看得见",
  "肉禽蛋品":"冷鲜直供 · 检疫合格",
  "乳品烘焙":"冷藏短保 · 当天烘焙",
  "休闲零食":"追剧解馋 · 囤货优选",
  "粮油调味":"厨房常备 · 一站购齐",
  "日用百货":"居家好物 · 整箱更省"
};

/* 首页轮播 */
window.BANNERS = [
  { img:"assets/images/b1.jpg", title:"新鲜果蔬 当日达", sub:"社区3公里 · 满59元免配送费", btn:"立即抢购", link:"category.html?cat=新鲜果蔬", theme:"green" },
  { img:"assets/images/b2.jpg", title:"线上下单 配送到家", sub:"最快30分钟送达 · 破损包赔", btn:"去逛逛", link:"category.html", theme:"blue" },
  { img:"assets/images/b3.jpg", title:"休闲零食 囤货节", sub:"坚果饼干大礼包 · 满99减18", btn:"抢零食", link:"category.html?cat=休闲零食", theme:"orange" }
];

/* 优惠券（模拟） */
window.COUPONS = [
  { id:"c5",  name:"新人无门槛券", amount:5,  threshold:0,  desc:"注册即可使用" },
  { id:"c59", name:"满59减8",     amount:8,  threshold:59, desc:"全场通用" },
  { id:"c99", name:"满99减18",    amount:18, threshold:99, desc:"囤货更划算" }
];

/* 模拟站长统计：IP 归属地库（演示用，非真实 IP 查询） */
window.IP_REGIONS = [
  { city:"辽宁·沈阳", isp:"中国联通", ip:"113.226.*.*", weight:34 },
  { city:"辽宁·大连", isp:"中国电信", ip:"218.25.*.*",  weight:12 },
  { city:"北京",     isp:"中国联通", ip:"123.125.*.*", weight:11 },
  { city:"上海",     isp:"中国电信", ip:"101.86.*.*",  weight:9 },
  { city:"广东·广州", isp:"中国移动", ip:"183.2.***.*", weight:8 },
  { city:"广东·深圳", isp:"中国电信", ip:"14.215.*.*", weight:7 },
  { city:"浙江·杭州", isp:"阿里巴巴", ip:"112.17.*.*",  weight:6 },
  { city:"四川·成都", isp:"中国电信", ip:"182.150.*.*", weight:5 },
  { city:"湖北·武汉", isp:"中国移动", ip:"111.17.*.*",  weight:4 },
  { city:"陕西·西安", isp:"中国联通", ip:"117.32.*.*",  weight:4 }
];

/* 模拟来源渠道（与推广方案对应） */
window.SOURCES = [
  { name:"微信社群", share:0.34 },
  { name:"线下地推", share:0.24 },
  { name:"搜索引擎", share:0.18 },
  { name:"朋友圈分享", share:0.14 },
  { name:"直接访问", share:0.10 }
];

window.HOT_KEYWORDS = ["苹果","牛奶","鸡蛋","大米","抽纸","坚果","薯片","洗衣液"];
