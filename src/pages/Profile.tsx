import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { api, fmtPrice } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

export default function Profile() {
  const { user, setUser, refresh } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [prefs, setPrefs] = useState(JSON.stringify(user?.preferences ?? {}, null, 2));
  const [coupon, setCoupon] = useState("");
  const [uploading, setUploading] = useState(false);

  if (!user) return <p className="text-zinc-500">Giriş yapmalısın.</p>;

  const saveProfile = async () => {
    try {
      const d = await api("/api/v2/users/me", { method: "PUT", body: { fullName, email } });
      setUser(d.user);
      toast.success("Profil güncellendi");
    } catch (e: any) {
      toast.error(e?.data?.error || e.message);
    }
  };

  const savePrefs = async () => {
    try {
      const parsed = JSON.parse(prefs);
      await api("/api/v2/users/me/preferences", { method: "PUT", body: { preferences: parsed } });
      toast.success("Tercihler kaydedildi");
      refresh();
    } catch (e: any) {
      toast.error(e?.data?.error || e.message);
    }
  };

  const uploadAvatar = async (f: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("avatar", f);
      const d = await api("/api/v2/users/me/avatar", { method: "POST", formData: fd });
      toast.success("Avatar yüklendi");
      setUser({ ...user, avatarUrl: d.avatarUrl });
    } catch (e: any) {
      toast.error(e?.data?.error || e.message);
    } finally {
      setUploading(false);
    }
  };

  const redeem = async () => {
    try {
      const d = await api("/api/v2/coupons/redeem", { method: "POST", body: { code: coupon } });
      toast.success(`${fmtPrice(d.credited)} bakiyene eklendi`);
      setUser({ ...user, balance: d.balance });
    } catch (e: any) {
      toast.error(e?.data?.error || e.message);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="flex flex-row items-center gap-4">
          {user.avatarUrl ? (
            <img src={user.avatarUrl} alt="avatar" className="w-16 h-16 rounded-full object-cover border border-zinc-700" />
          ) : (
            <div className="w-16 h-16 rounded-full bg-violet-600/30 flex items-center justify-center text-2xl">👤</div>
          )}
          <div>
            <CardTitle className="flex items-center gap-2">
              {user.username}
              <Badge variant={user.role === "admin" ? "destructive" : "secondary"}>{user.role}</Badge>
            </CardTitle>
            <CardDescription className="text-zinc-500">
              Bakiye: <span className="text-emerald-400 font-semibold">{fmtPrice(user.balance)}</span>
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label>Ad Soyad</Label>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} className="bg-zinc-950 border-zinc-700" />
          </div>
          <div>
            <Label>E-posta</Label>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} className="bg-zinc-950 border-zinc-700" />
          </div>
          <Button onClick={saveProfile} className="bg-violet-600 hover:bg-violet-500">Kaydet</Button>
          <div className="pt-2">
            <Label>Avatar Yükle</Label>
            <Input
              type="file"
              disabled={uploading}
              onChange={(e) => e.target.files?.[0] && uploadAvatar(e.target.files[0])}
              className="bg-zinc-950 border-zinc-700 mt-1"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-base">Kuponu Bakiyeye Çevir</CardTitle>
          <CardDescription className="text-zinc-500">Hediye çeki kodunu gir, bakiyene eklensin.</CardDescription>
        </CardHeader>
        <CardContent className="flex gap-2">
          <Input value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="KUPON KODU" className="bg-zinc-950 border-zinc-700" />
          <Button onClick={redeem} className="bg-violet-600 hover:bg-violet-500 shrink-0">Çevir</Button>
        </CardContent>
      </Card>

      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-base">Gelişmiş Tercihler (JSON)</CardTitle>
          <CardDescription className="text-zinc-500">
            Tercih nesnen sunucuda mevcut tercihlerinle derin birleştirilir.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <Textarea
            value={prefs}
            onChange={(e) => setPrefs(e.target.value)}
            rows={6}
            className="bg-zinc-950 border-zinc-700 font-mono text-xs"
          />
          <Button onClick={savePrefs} variant="outline" className="border-zinc-700">Tercihleri Kaydet</Button>
        </CardContent>
      </Card>
    </div>
  );
}
