import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

const GROUPS: { name: string; note?: string; routes: { m: string; p: string; d: string; auth?: boolean }[] }[] = [
  {
    name: "Kimlik Doğrulama",
    routes: [
      { m: "POST", p: "/api/v2/auth/register", d: "Yeni hesap oluştur" },
      { m: "POST", p: "/api/v2/auth/login", d: "JWT al (24s geçerli)" },
      { m: "POST", p: "/api/v2/auth/forgot", d: "4 haneli sıfırlama PIN'i gönder" },
      { m: "POST", p: "/api/v2/auth/reset", d: "PIN + yeni şifre ile sıfırla" },
    ],
  },
  {
    name: "Ürünler",
    routes: [
      { m: "GET", p: "/api/v2/products", d: "Ürün listesi" },
      { m: "GET", p: "/api/v2/products/:id", d: "Ürün detayı" },
      { m: "GET", p: "/api/v2/products/:id/reviews", d: "Ürün yorumları" },
      { m: "POST", p: "/api/v2/products/:id/reviews", d: "Yorum ekle", auth: true },
      { m: "POST", p: "/api/v2/products/fetch-image", d: "URL'den ürün görseli çek (sunucu tarafı)" },
    ],
  },
  {
    name: "Kullanıcılar",
    routes: [
      { m: "GET", p: "/api/v2/users/:id", d: "Genel kullanıcı profili" },
      { m: "GET", p: "/api/v2/users/me/profile", d: "Kendi profilin", auth: true },
      { m: "PUT", p: "/api/v2/users/me", d: "Profil güncelle", auth: true },
      { m: "PUT", p: "/api/v2/users/me/preferences", d: "Tercihleri derin birleştir", auth: true },
      { m: "POST", p: "/api/v2/users/me/avatar", d: "Avatar yükle (multipart)", auth: true },
    ],
  },
  {
    name: "Sipariş & Kupon",
    routes: [
      { m: "GET", p: "/api/v2/orders", d: "Siparişlerin", auth: true },
      { m: "GET", p: "/api/v2/orders/:id", d: "Sipariş detayı", auth: true },
      { m: "POST", p: "/api/v2/orders", d: "Sipariş oluştur", auth: true },
      { m: "POST", p: "/api/v2/coupons/redeem", d: "Kuponu bakiyeye çevir", auth: true },
    ],
  },
  {
    name: "Yönetim",
    note: "Yalnızca yetkili personel.",
    routes: [
      { m: "GET", p: "/api/v2/admin/stats", d: "Genel istatistikler", auth: true },
      { m: "GET", p: "/api/v2/admin/users", d: "Tüm kullanıcılar", auth: true },
      { m: "DELETE", p: "/api/v2/admin/users/:id", d: "Kullanıcı sil", auth: true },
      { m: "GET", p: "/api/v2/admin/vault", d: "Şirket kasası", auth: true },
    ],
  },
  {
    name: "Eski Sürüm",
    note: "⚠️ DEPRECATED — v1 yakında kaldırılacak.",
    routes: [
      { m: "GET", p: "/api/v1/status", d: "Sürüm durumu" },
      { m: "GET", p: "/api/v1/users", d: "Kullanıcı listesi (eski format)" },
    ],
  },
];

const methodColor: Record<string, string> = {
  GET: "text-emerald-400",
  POST: "text-amber-400",
  PUT: "text-cyan-400",
  DELETE: "text-red-400",
};

export default function ApiDocs() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold">🧩 Geliştirici Portalı</h1>
        <p className="text-zinc-400 mt-2 text-sm">
          NovaShop REST API referansı. Kimlik doğrulama: <code className="text-violet-300">Authorization: Bearer &lt;token&gt;</code>
        </p>
      </div>
      {GROUPS.map((g) => (
        <Card key={g.name} className="bg-zinc-900 border-zinc-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{g.name}</CardTitle>
            {g.note && <CardDescription className="text-amber-400/80 text-xs">{g.note}</CardDescription>}
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="border-zinc-800">
                  <TableHead className="w-20">Metot</TableHead>
                  <TableHead>Yol</TableHead>
                  <TableHead>Açıklama</TableHead>
                  <TableHead className="w-16">Auth</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {g.routes.map((r) => (
                  <TableRow key={r.m + r.p} className="border-zinc-800">
                    <TableCell className={`font-mono text-xs font-bold ${methodColor[r.m]}`}>{r.m}</TableCell>
                    <TableCell className="font-mono text-xs text-zinc-300">{r.p}</TableCell>
                    <TableCell className="text-xs text-zinc-500">{r.d}</TableCell>
                    <TableCell>{r.auth ? <Badge variant="secondary" className="text-[10px]">Bearer</Badge> : "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
