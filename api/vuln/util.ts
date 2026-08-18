import crypto from "node:crypto";

// ============================================================================
// ⚠️ BU DOSYA KASITLI OLARAK ZAFİYETLİDİR — güvenlik eğitimi laboratuvarı.
// Gerçek bir projede BU DESENLERİ KULLANMAYIN.
// ============================================================================

// Zafiyet [JWT-1]: zayıf, sözlüklerde bulunan imza anahtarı
export const JWT_SECRET = "secret";

function b64url(buf: Buffer | string): string {
  return Buffer.from(buf)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function b64urlDecode(s: string): string {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return Buffer.from(s, "base64").toString("utf8");
}

export function signJwt(payload: Record<string, unknown>): string {
  const header = { alg: "HS256", typ: "JWT" };
  const h = b64url(JSON.stringify(header));
  const p = b64url(JSON.stringify(payload));
  const sig = crypto
    .createHmac("sha256", JWT_SECRET)
    .update(`${h}.${p}`)
    .digest();
  return `${h}.${p}.${b64url(sig)}`;
}

// Zafiyet [JWT-2]: alg kontrolü token'ın kendisine güveniyor → alg:none kabulü
export function verifyJwt(token: string): Record<string, any> {
  const parts = token.split(".");
  if (parts.length < 2) throw new Error("malformed token");
  const header = JSON.parse(b64urlDecode(parts[0]));
  const payload = JSON.parse(b64urlDecode(parts[1]));

  if (header.alg === "none") {
    // imza kontrolü atlanıyor!
    return payload;
  }
  if (header.alg === "HS256") {
    const expected = crypto
      .createHmac("sha256", JWT_SECRET)
      .update(`${parts[0]}.${parts[1]}`)
      .digest();
    const given = Buffer.from(
      (parts[2] || "").replace(/-/g, "+").replace(/_/g, "/"),
      "base64",
    );
    if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) {
      throw new Error("invalid signature");
    }
    return payload;
  }
  throw new Error(`unsupported alg: ${header.alg}`);
}

// Zafiyet [HASH]: tuzsuz, hızlı hash (SHA-256) — kaba kuvvete açık
export function hashPassword(pw: string): string {
  return crypto.createHash("sha256").update(pw).digest("hex");
}

// Tercih nesnelerinin ortak prototipi. Uygulama genelinde tercih/bayrak
// nesneleri Object.create(PREFS_PROTO) ile üretiliyor.
// Zafiyet [PP]: deepMerge'de __proto__ koruması olmadığı için bu prototip
// zinciri dışarıdan kirletilebiliyor (prototype pollution).
export const PREFS_PROTO: Record<string, any> = { theme: "dark" };

export function newPrefs(base?: Record<string, any>): any {
  return Object.assign(Object.create(PREFS_PROTO), base ?? {});
}

// Zafiyet [PP]: __proto__ koruması olmayan rekürsif birleştirme
// → prototype pollution
export function deepMerge(target: any, source: any): any {
  for (const key in source) {
    if (source[key] !== null && typeof source[key] === "object") {
      if (!target[key]) target[key] = {};
      deepMerge(target[key], source[key]);
    } else {
      target[key] = source[key];
    }
  }
  return target;
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
