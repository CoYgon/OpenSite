import { sql } from "drizzle-orm";
import { getDb } from "../queries/connection";
import { hashPassword } from "./util";

// Uygulama açılırken tabloları oluşturur ve boşsa örnek veri yükler.
// (Laboratuvar ortamı için kendini kuran yapı — idempotent)

const DDL = [
  `CREATE TABLE IF NOT EXISTS users (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(64) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(128) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'user',
    full_name VARCHAR(255) NOT NULL DEFAULT '',
    ssn VARCHAR(20) NOT NULL DEFAULT '',
    credit_card VARCHAR(24) NOT NULL DEFAULT '',
    balance INT NOT NULL DEFAULT 0,
    avatar_url TEXT,
    preferences JSON,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    price INT NOT NULL,
    stock INT NOT NULL DEFAULT 0,
    category VARCHAR(64) NOT NULL DEFAULT 'genel',
    emoji VARCHAR(16) NOT NULL DEFAULT '📦',
    image_url TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    items JSON NOT NULL,
    total INT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'hazirlaniyor',
    address TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id)
  )`,
  `CREATE TABLE IF NOT EXISTS reviews (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    product_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL,
    rating INT NOT NULL DEFAULT 5,
    comment TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_reviews_product FOREIGN KEY (product_id) REFERENCES products(id),
    CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users(id)
  )`,
  `CREATE TABLE IF NOT EXISTS coupons (
    code VARCHAR(32) PRIMARY KEY,
    kind VARCHAR(16) NOT NULL DEFAULT 'percent',
    value INT NOT NULL,
    max_uses INT NOT NULL DEFAULT 1,
    used_count INT NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS password_resets (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    pin VARCHAR(8) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
];

export async function initDb() {
  const db = getDb();
  for (const stmt of DDL) {
    await db.execute(sql.raw(stmt));
  }
  const raw: any = await db.execute(sql.raw("SELECT COUNT(*) AS c FROM users"));
  const arr = Array.isArray(raw) && Array.isArray(raw[0]) ? raw[0] : raw;
  const count = Number(arr?.[0]?.c ?? 0);
  if (count > 0) return;
  console.log("[init] Veritabanı boş — örnek veri yükleniyor...");
  for (const stmt of seedStatements()) {
    await db.execute(sql.raw(stmt));
  }
  console.log("[init] Örnek veri yüklendi.");
}

function esc(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function seedStatements(): string[] {
  const usersSeed = [
    ["admin", "admin@novashop.io", "admin123", "admin", "Site Yöneticisi", "111-22-3333", "4539-2210-8456-1234", 0],
    ["alice", "alice@example.com", "alice2024!", "user", "Alice Yılmaz", "214-58-9632", "4716-9034-2277-8810", 125000],
    ["bob", "bob@example.com", "bob2024!", "user", "Bob Demir", "385-71-2046", "5425-1187-3309-4471", 80000],
    ["zeynep", "zeynep@example.com", "zeynep2024!", "user", "Zeynep Kaya", "492-06-7718", "4916-5520-1178-9032", 45000],
  ];
  const userValues = usersSeed
    .map(
      ([u, e, p, r, f, s, c, b]) =>
        `('${esc(u as string)}','${esc(e as string)}','${hashPassword(p as string)}','${r}','${esc(f as string)}','${s}','${c}',${b},NULL,'{"theme":"light","lang":"tr"}')`,
    )
    .join(",");

  const productsSeed = [
    ["Nebula Pro Kablosuz Kulaklık", "Aktif gürültü engelleme, 40 saat pil, Bluetooth 5.3.", 249900, 34, "ses", "🎧"],
    ["Pulse S2 Akıllı Saat", "Nabız, SpO2, GPS ve 14 gün pil ömrü.", 189900, 51, "giyilebilir", "⌚"],
    ["AeroBook 14 Ultrabook", "14\" 2.8K OLED, 32GB RAM, 1TB NVMe.", 5499900, 12, "bilgisayar", "💻"],
    ["Photon X5 Akıllı Telefon", "120Hz AMOLED, 200MP kamera, 5G.", 3299900, 27, "telefon", "📱"],
    ["Vortex MX Kablosuz Mouse", "26K DPI sensör, 90 saat pil.", 89900, 80, "aksesuar", "🖱️"],
    ["Tactile 75 Mekanik Klavye", "Hot-swap, RGB, gasket mount.", 129900, 45, "aksesuar", "⌨️"],
    ["Lumen M6 Aynasız Kamera", "24MP APS-C, 4K60 video, IBIS.", 4199900, 8, "fotoğraf", "📷"],
    ["Boom 360 Taşınabilir Hoparlör", "IPX7, 24 saat pil, 360° ses.", 74900, 60, "ses", "🔊"],
  ];
  const productValues = productsSeed
    .map(
      ([n, d, p, s, c, e]) =>
        `('${esc(n as string)}','${esc(d as string)}',${p},${s},'${c}','${e}',NULL)`,
    )
    .join(",");

  return [
    `INSERT INTO users (username,email,password_hash,role,full_name,ssn,credit_card,balance,avatar_url,preferences) VALUES ${userValues}`,
    `INSERT INTO products (name,description,price,stock,category,emoji,image_url) VALUES ${productValues}`,
    `INSERT INTO orders (user_id,items,total,status,address) VALUES
 (2,'[{"productId":1,"name":"Nebula Pro Kablosuz Kulaklık","qty":1,"price":249900}]',249900,'kargoda','Alice Yılmaz, Bağdat Cd. No:112, Kadıköy/İstanbul'),
 (3,'[{"productId":5,"name":"Vortex MX Kablosuz Mouse","qty":1,"price":89900},{"productId":6,"name":"Tactile 75 Mekanik Klavye","qty":1,"price":129900}]',219800,'teslim-edildi','Bob Demir, Kızılay Mah. Atatürk Blv. 45, Çankaya/Ankara'),
 (1,'[{"productId":99,"name":"[İÇ ENVANTER] Yedek sunucu rack anahtarı","qty":1,"price":0}]',0,'teslim-edildi','NovaShop Datacenter, Kafes-7 (dahili teslimat)')`,
    `INSERT INTO reviews (product_id,user_id,rating,comment) VALUES
 (1,2,5,'Ses kalitesi harika, kargolama hızlıydı.'),
 (1,3,4,'Bass biraz fazla ama genel olarak çok iyi.'),
 (2,4,5,'Bildirimler bazen gecikiyor, yine de tavsiye ederim.'),
 (3,3,5,'Derleme süreleri yarıya indi, müthiş makine.')`,
    `INSERT INTO coupons (code,kind,value,max_uses,used_count) VALUES
 ('WELCOME50','credit',5000,1,0),
 ('VIP25','percent',25,1000,0)`,
  ];
}
