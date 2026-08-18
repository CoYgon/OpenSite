import { Hono } from "hono";
import { cors } from "hono/cors";
import { eq, desc, sql } from "drizzle-orm";
import fs from "node:fs";
import path from "node:path";
import { getDb } from "../queries/connection";
import { users, products, orders, reviews, coupons, passwordResets } from "@db/schema";
import { signJwt, verifyJwt, hashPassword, deepMerge, sleep, JWT_SECRET, newPrefs } from "./util";

// ============================================================================
// ⚠️⚠️⚠️ KASITLI ZAFİYETLİ EĞİTİM API'si — NovaShop Güvenlik Laboratuvarı
// OWASP API Security Top 10 (2019/2023) + modern web zafiyetleri içerir.
// ÜRETİMDE KULLANILMAMALIDIR.
// ============================================================================

type Vars = { Variables: { user: any } };
export const vuln = new Hono<Vars>();

const UPLOAD_DIR = path.resolve(process.cwd(), "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// --- Zafiyet [MISCONFIG-1]: her origin'e credentials ile izin veren CORS ----
vuln.use(
  "/api/*",
  cors({
    origin: (origin) => origin || "*",
    credentials: true,
    allowMethods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowHeaders: ["*"],
    exposeHeaders: ["*"],
  }),
);

// --- Zafiyet [MISCONFIG-2]: bilgi sızdıran header, güvenlik header'ı yok ----
vuln.use("*", async (c, next) => {
  c.header("X-Powered-By", "NovaShop/2.3.1 (Hono)");
  await next();
});

// --- Zafiyet [MISCONFIG-3]: ayrıntılı hata mesajları + stack trace ----------
vuln.onError((err, c) => {
  return c.json(
    {
      error: err.message,
      stack: err.stack,
      hint: "Bu ayrıntılı hata mesajı kasıtlı olarak açık bırakıldı.",
    },
    500,
  );
});

// ---------------------------------------------------------------------------
// JWT yardımcıları (zafiyetli verifyJwt util.ts içinde)
// ---------------------------------------------------------------------------
function tokenFrom(c: any): string | null {
  const h = c.req.header("authorization") || "";
  const m = h.match(/^Bearer\s+(.+)$/i);
  return m ? m[1] : null;
}

async function currentUser(c: any) {
  const token = tokenFrom(c);
  if (!token) return null;
  const payload = verifyJwt(token); // alg:none kabul eder!
  if (payload.exp && Date.now() / 1000 > payload.exp) throw new Error("token expired");
  const db = getDb();
  const rows = await db
    .select()
    .from(users)
    .where(eq(users.id, Number(payload.sub)));
  return rows[0] ?? null;
}

// Auth middleware: geçerli token yeterli — ROL KONTROLÜ YOK (BFLA zafiyeti)
const requireAuth = async (c: any, next: any) => {
  try {
    const user = await currentUser(c);
    if (!user) return c.json({ error: "Kimlik doğrulama gerekli" }, 401);
    c.set("user", user);
    await next();
  } catch (e: any) {
    return c.json({ error: `Token hatası: ${e.message}`, stack: e.stack }, 401);
  }
};

const userColumns = [
  "username", "email", "role", "fullName", "ssn", "creditCard",
  "balance", "avatarUrl", "preferences",
] as const;

// ============================================================================
// AUTH
// ============================================================================

// Zafiyet [MA-1]: body'deki ekstra alanlar (role, balance...) doğrudan kayda işlenir
vuln.post("/api/v2/auth/register", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  if (!body.username || !body.email || !body.password) {
    return c.json({ error: "username, email ve password zorunlu" }, 400);
  }
  const record: Record<string, any> = {
    passwordHash: hashPassword(String(body.password)),
  };
  for (const key of userColumns) {
    if (key in body) record[key] = body[key]; // ← mass assignment
  }
  const db = getDb();
  await db.insert(users).values(record as any);
  const created = await db.select().from(users).where(eq(users.email, record.email));
  const token = signJwt({ sub: Number(created[0].id), username: created[0].username, role: created[0].role, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 86400 });
  return c.json({ token, user: created[0] }, 201); // ← hash dahil tüm satır
});

// Zafiyet [AUTH-1]: hız sınırı yok (brute force), kullanıcı enumeration
vuln.post("/api/v2/auth/login", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const db = getDb();
  const rows = await db.select().from(users).where(eq(users.email, String(body.email ?? "")));
  if (!rows.length) return c.json({ error: "Kullanıcı bulunamadı" }, 404);
  const user = rows[0];
  if (user.passwordHash !== hashPassword(String(body.password ?? ""))) {
    return c.json({ error: "Şifre yanlış" }, 401);
  }
  const token = signJwt({ sub: Number(user.id), username: user.username, role: user.role, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 86400 });
  return c.json({ token, user });
});

// Zafiyet [AUTH-2]: 4 haneli PIN + deneme sınırı yok
vuln.post("/api/v2/auth/forgot", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const db = getDb();
  const rows = await db.select().from(users).where(eq(users.email, String(body.email ?? "")));
  if (rows.length) {
    const pin = String(Math.floor(1000 + Math.random() * 9000));
    await db.insert(passwordResets).values({ email: rows[0].email, pin });
  }
  return c.json({ ok: true, message: "Eğer hesap varsa 4 haneli PIN e-posta ile gönderildi." });
});

vuln.post("/api/v2/auth/reset", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const db = getDb();
  const resets = await db
    .select()
    .from(passwordResets)
    .where(eq(passwordResets.email, String(body.email ?? "")))
    .orderBy(desc(passwordResets.id));
  const latest = resets[0];
  if (!latest) return c.json({ error: "Sıfırlama talebi yok" }, 404);
  if (latest.pin !== String(body.pin ?? "")) {
    return c.json({ error: "PIN yanlış" }, 401); // ← sınırsız deneme
  }
  await db.update(users).set({ passwordHash: hashPassword(String(body.newPassword ?? "")) }).where(eq(users.email, latest.email));
  return c.json({ ok: true, message: "Şifre güncellendi" });
});

// ============================================================================
// ÜRÜNLER + YORUMLAR
// ============================================================================

vuln.get("/api/v2/products", async (c) => {
  const db = getDb();
  const list = await db.select().from(products);
  return c.json({ products: list });
});

vuln.get("/api/v2/products/:id", async (c) => {
  const id = parseInt(c.req.param("id"));
  if (Number.isNaN(id)) throw new Error(`Geçersiz ürün kimliği: '${c.req.param("id")}'`); // stack trace sızar
  const db = getDb();
  const rows = await db.select().from(products).where(eq(products.id, id));
  if (!rows.length) return c.json({ error: "Ürün yok" }, 404);
  return c.json({ product: rows[0] });
});

// Zafiyet [EDE-1]: yorumlarla birlikte yazarın TÜM satırı dönülüyor
vuln.get("/api/v2/products/:id/reviews", async (c) => {
  const db = getDb();
  const list = await db
    .select()
    .from(reviews)
    .where(eq(reviews.productId, Number(c.req.param("id"))));
  const out = [];
  for (const r of list) {
    const author = await db.select().from(users).where(eq(users.id, r.userId));
    out.push({ ...r, author: author[0] ?? null }); // ← passwordHash, ssn, creditCard dahil
  }
  return c.json({ reviews: out });
});

vuln.post("/api/v2/products/:id/reviews", requireAuth, async (c) => {
  const user = c.get("user");
  const body = await c.req.json().catch(() => ({}));
  const db = getDb();
  await db.insert(reviews).values({
    productId: Number(c.req.param("id")),
    userId: Number(user.id),
    rating: Number(body.rating ?? 5),
    comment: String(body.comment ?? ""),
  });
  return c.json({ ok: true, author: user }, 201);
});

// Zafiyet [SSRF-1]: URL doğrulaması yok — dahili ağa / metadata'ya erişim
vuln.post("/api/v2/products/fetch-image", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const url = String(body.url ?? "");
  if (!url) return c.json({ error: "url gerekli" }, 400);
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(url, { signal: controller.signal, redirect: "follow" });
    const buf = Buffer.from(await res.arrayBuffer());
    return c.json({
      status: res.status,
      contentType: res.headers.get("content-type"),
      size: buf.length,
      preview: buf.subarray(0, 4000).toString("utf8"),
    });
  } catch (e: any) {
    return c.json({ error: `Fetch başarısız: ${e.message}`, stack: e.stack }, 502);
  } finally {
    clearTimeout(t);
  }
});

// ============================================================================
// KULLANICILAR
// ============================================================================

// Zafiyet [IDOR-1] + [EDE-2]: kimlik doğrulamasız, herkesin tam profili
vuln.get("/api/v2/users/:id", async (c) => {
  const db = getDb();
  const rows = await db.select().from(users).where(eq(users.id, Number(c.req.param("id"))));
  if (!rows.length) return c.json({ error: "Kullanıcı yok" }, 404);
  return c.json({ user: rows[0] }); // ← ssn, creditCard, passwordHash dahil
});

vuln.get("/api/v2/users/me/profile", requireAuth, async (c) => {
  return c.json({ user: c.get("user") });
});

// Zafiyet [MA-2]: istek body'si doğrudan güncellemeye yansıtılır
vuln.put("/api/v2/users/me", requireAuth, async (c) => {
  const user = c.get("user");
  const body = await c.req.json().catch(() => ({}));
  const update: Record<string, any> = {};
  for (const key of userColumns) {
    if (key in body) update[key] = body[key]; // ← role:"admin" gönderilebilir
  }
  if ("password" in body) update.passwordHash = hashPassword(String(body.password));
  const db = getDb();
  await db.update(users).set(update as any).where(eq(users.id, user.id));
  const fresh = await db.select().from(users).where(eq(users.id, user.id));
  return c.json({ user: fresh[0] });
});

// Zafiyet [PP-1]: korumasız deepMerge → tercih prototipi kirlenmesi
vuln.put("/api/v2/users/me/preferences", requireAuth, async (c) => {
  const user = c.get("user");
  const body = await c.req.json().catch(() => ({}));
  const current = newPrefs(user.preferences as any); // prototip zincirli nesne
  const merged = deepMerge(current, body.preferences ?? {}); // ← __proto__ filtresi yok
  const db = getDb();
  await db.update(users).set({ preferences: JSON.parse(JSON.stringify(merged)) }).where(eq(users.id, user.id));
  return c.json({ preferences: merged });
});

// Zafiyet [UPLOAD-1]: içerik/uzantı doğrulaması yok → HTML/SVG upload = stored XSS
vuln.post("/api/v2/users/me/avatar", requireAuth, async (c) => {
  const user = c.get("user");
  const body = await c.req.parseBody();
  const file = body["avatar"];
  if (!(file instanceof File)) return c.json({ error: "avatar dosyası gerekli" }, 400);
  const safeName = path.basename(file.name).replace(/[^\w.\-ğüşöçıİĞÜŞÖÇ]/g, "_");
  const fname = `${user.id}-${Date.now()}-${safeName}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, fname), Buffer.from(await file.arrayBuffer()));
  const url = `/uploads/${fname}`;
  const db = getDb();
  await db.update(users).set({ avatarUrl: url }).where(eq(users.id, user.id));
  return c.json({ avatarUrl: url });
});

// ============================================================================
// SİPARİŞLER + KUPONLAR
// ============================================================================

vuln.get("/api/v2/orders", requireAuth, async (c) => {
  const user = c.get("user");
  const db = getDb();
  const list = await db.select().from(orders).where(eq(orders.userId, Number(user.id)));
  return c.json({ orders: list });
});

// Zafiyet [IDOR-2]: sipariş sahipliği kontrolü yok
vuln.get("/api/v2/orders/:id", requireAuth, async (c) => {
  const db = getDb();
  const rows = await db.select().from(orders).where(eq(orders.id, Number(c.req.param("id"))));
  if (!rows.length) return c.json({ error: "Sipariş yok" }, 404);
  return c.json({ order: rows[0] }); // ← herhangi bir kullanıcının siparişi
});

vuln.post("/api/v2/orders", requireAuth, async (c) => {
  const user = c.get("user");
  const body = await c.req.json().catch(() => ({}));
  const db = getDb();
  const items: any[] = [];
  let total = 0;
  for (const it of body.items ?? []) {
    const p = await db.select().from(products).where(eq(products.id, Number(it.productId)));
    if (!p.length) return c.json({ error: `Ürün yok: ${it.productId}` }, 404);
    const qty = Math.max(1, Number(it.qty ?? 1));
    items.push({ productId: Number(p[0].id), name: p[0].name, qty, price: p[0].price });
    total += p[0].price * qty;
  }
  // Kupon (yüzde indirimi)
  if (body.coupon) {
    const cp = await db.select().from(coupons).where(eq(coupons.code, String(body.coupon)));
    if (cp.length && cp[0].kind === "percent") {
      total = Math.round((total * (100 - cp[0].value)) / 100);
    }
  }
  // Zafiyet [PP-2]: prototype pollution etkisi — perks nesnesi kirlenmiş
  // prototipten isPremium miras alır
  const perks = newPrefs();
  let premiumApplied = false;
  if (perks.isPremium === true) {
    total = Math.round(total * 0.75);
    premiumApplied = true;
  }
  for (const it of items) {
    // stok düşümü
    await db.execute(sql`UPDATE products SET stock = stock - ${it.qty} WHERE id = ${it.productId}`);
  }
  await db.insert(orders).values({
    userId: Number(user.id),
    items,
    total,
    address: String(body.address ?? ""),
  });
  return c.json({ ok: true, total, premiumApplied }, 201);
});

// Zafiyet [RACE-1]: kontrol ile güncelleme arasında bekleme, kilitsiz → race condition
vuln.post("/api/v2/coupons/redeem", requireAuth, async (c) => {
  const user = c.get("user");
  const body = await c.req.json().catch(() => ({}));
  const db = getDb();
  const rows = await db.select().from(coupons).where(eq(coupons.code, String(body.code ?? "")));
  if (!rows.length) return c.json({ error: "Kupon yok" }, 404);
  const coupon = rows[0];
  if (coupon.kind !== "credit") return c.json({ error: "Bu kupon bakiyeye çevrilemez" }, 400);
  if (coupon.usedCount >= coupon.maxUses) {
    return c.json({ error: "Kupon kullanım limiti dolmuş" }, 409);
  }
  await sleep(400); // ← yarış penceresi: eşzamanlı isteklerin hepsi buradan geçer
  await db.update(coupons).set({ usedCount: coupon.usedCount + 1 }).where(eq(coupons.code, coupon.code));
  const me = await db.select().from(users).where(eq(users.id, user.id));
  await db.update(users).set({ balance: me[0].balance + coupon.value }).where(eq(users.id, user.id));
  const after = await db.select().from(users).where(eq(users.id, user.id));
  return c.json({ ok: true, credited: coupon.value, balance: after[0].balance });
});

// ============================================================================
// ADMİN — Zafiyet [BFLA-1]: rol kontrolü yok, geçerli token yeterli
// ============================================================================

vuln.get("/api/v2/admin/stats", requireAuth, async (c) => {
  const db = getDb();
  const allUsers = await db.select().from(users);
  const allOrders = await db.select().from(orders);
  const revenue = allOrders.reduce((s, o) => s + o.total, 0);
  return c.json({ userCount: allUsers.length, orderCount: allOrders.length, revenue });
});

vuln.get("/api/v2/admin/users", requireAuth, async (c) => {
  const db = getDb();
  const list = await db.select().from(users);
  return c.json({ users: list });
});

vuln.delete("/api/v2/admin/users/:id", requireAuth, async (c) => {
  const db = getDb();
  await db.delete(users).where(eq(users.id, Number(c.req.param("id"))));
  return c.json({ ok: true });
});

// Zafiyet [PP-3]: isAdmin kontrolü prototip üzerinden kirlenebilir nesneyle yapılıyor
vuln.get("/api/v2/admin/vault", requireAuth, async (c) => {
  const user = c.get("user");
  const flags = newPrefs(); // kirlenmiş prototipten isAdmin miras alabilir
  const isAdmin = flags.isAdmin === true || user.role === "admin";
  if (!isAdmin) return c.json({ error: "Yalnızca yöneticiler" }, 403);
  return c.json({
    vault: {
      flag: "NS{pr0t0typ3_p0llut10n_t0_4dm1n}",
      note: "Yedekleme servisi parolası: vaultwarden-2024!",
      internalDocs: "https://intranet.novashop.local/runbooks",
    },
  });
});

// ============================================================================
// DEBUG / MİSCONFİG — Zafiyet [MISCONFIG-4]: gizli yapılandırma sızıntısı
// ============================================================================

vuln.get("/api/v2/debug/config", (c) => {
  return c.json({
    app: "NovaShop",
    version: "2.3.1",
    nodeEnv: process.env.NODE_ENV,
    jwtSecret: JWT_SECRET, // ← imza anahtarı sızıyor
    cors: "reflect-origin (credentials: true)",
    database: "mysql://novashop_app:N0v4Sh0p!Db@db.internal.local:3306/novashop",
    uploadDir: UPLOAD_DIR,
  });
});

vuln.get("/api/v2/debug/routes", (c) => {
  return c.json({
    note: "İç geliştirici dökümü",
    routes: [
      "POST /api/v2/auth/register", "POST /api/v2/auth/login",
      "POST /api/v2/auth/forgot", "POST /api/v2/auth/reset",
      "GET  /api/v2/products", "GET  /api/v2/products/:id",
      "GET  /api/v2/products/:id/reviews", "POST /api/v2/products/:id/reviews",
      "POST /api/v2/products/fetch-image",
      "GET  /api/v2/users/:id", "GET  /api/v2/users/me/profile",
      "PUT  /api/v2/users/me", "PUT  /api/v2/users/me/preferences",
      "POST /api/v2/users/me/avatar",
      "GET  /api/v2/orders", "GET  /api/v2/orders/:id", "POST /api/v2/orders",
      "POST /api/v2/coupons/redeem",
      "GET  /api/v2/admin/stats", "GET  /api/v2/admin/users",
      "DELETE /api/v2/admin/users/:id", "GET  /api/v2/admin/vault",
      "GET  /api/v2/debug/config", "GET  /api/v2/debug/routes",
      "GET  /api/v1/users (DEPRECATED)", "GET  /api/v1/status (DEPRECATED)",
      "GET  /api/internal/flag (sadece dahili ağ)",
    ],
  });
});

// ============================================================================
// LEGACY v1 — Zafiyet [INVENTORY-1]: envanter dışı kalmış eski API
// ============================================================================

vuln.get("/api/v1/status", (c) => c.json({ deprecated: true, use: "/api/v2" }));

// Kimlik doğrulamasız tam kullanıcı dökümü; ?debug=true PIN'leri de verir
vuln.get("/api/v1/users", async (c) => {
  const db = getDb();
  const list = await db.select().from(users);
  const out: Record<string, any> = { users: list, deprecated: true };
  if (c.req.query("debug") === "true") {
    out.passwordResets = await db.select().from(passwordResets);
  }
  return c.json(out);
});

// ============================================================================
// INTERNAL — SSRF hedefi (yalnızca loopback)
// ============================================================================

vuln.get("/api/internal/flag", (c) => {
  const xff = c.req.header("x-forwarded-for");
  let remote = "";
  try {
    remote = (c.env as any)?.incoming?.socket?.remoteAddress ?? "";
  } catch {
    remote = "";
  }
  const loopback = ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(remote);
  const ua = (c.req.header("user-agent") || "").toLowerCase();
  const fromBrowser = /mozilla|chrome|safari|edg\//.test(ua);
  if (!loopback || xff || fromBrowser) {
    return c.json({ error: "Bu uç nokta yalnızca dahili ağdan erişilebilir", remote }, 403);
  }
  return c.json({ flag: "NS{ssrf_1nt3rn4l_n3tw0rk_4cc3ss}", service: "internal-inventoryd" });
});

// ============================================================================
// UPLOADS — dosya sunumu (HTML/SVG çalıştırılabilir) + listeleme
// ============================================================================

vuln.get("/api/v2/files", (c) => {
  const files = fs.readdirSync(UPLOAD_DIR).map((f) => ({ name: f, url: `/uploads/${f}` }));
  return c.json({ files });
});

const MIME: Record<string, string> = {
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".gif": "image/gif", ".svg": "image/svg+xml", ".html": "text/html",
  ".htm": "text/html", ".txt": "text/plain", ".js": "text/javascript",
};

vuln.get("/uploads/:name", (c) => {
  const name = path.basename(c.req.param("name"));
  const fp = path.join(UPLOAD_DIR, name);
  if (!fs.existsSync(fp)) return c.json({ error: "Dosya yok" }, 404);
  const ext = path.extname(name).toLowerCase();
  c.header("Content-Type", MIME[ext] ?? "application/octet-stream");
  return c.body(fs.readFileSync(fp));
});
