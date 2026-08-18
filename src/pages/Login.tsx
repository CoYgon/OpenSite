import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

export default function Login() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [pin, setPin] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const wrap = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
      navigate("/");
    } catch (e: any) {
      toast.error(e?.data?.error || e.message, {
        description: e?.data?.stack ? String(e.data.stack).split("\n")[0] : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle>Hesap</CardTitle>
          <CardDescription className="text-zinc-500">
            Demo hesaplar: alice@example.com / alice2024!
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="login">
            <TabsList className="grid grid-cols-3 w-full bg-zinc-950">
              <TabsTrigger value="login">Giriş</TabsTrigger>
              <TabsTrigger value="register">Kayıt</TabsTrigger>
              <TabsTrigger value="reset">Sıfırla</TabsTrigger>
            </TabsList>

            <TabsContent value="login" className="space-y-3 pt-4">
              <div>
                <Label>E-posta</Label>
                <Input value={email} onChange={(e) => setEmail(e.target.value)} className="bg-zinc-950 border-zinc-700" placeholder="alice@example.com" />
              </div>
              <div>
                <Label>Şifre</Label>
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="bg-zinc-950 border-zinc-700" />
              </div>
              <Button disabled={busy} onClick={() => wrap(() => login(email, password))} className="w-full bg-violet-600 hover:bg-violet-500">
                Giriş Yap
              </Button>
            </TabsContent>

            <TabsContent value="register" className="space-y-3 pt-4">
              <div>
                <Label>Kullanıcı adı</Label>
                <Input value={username} onChange={(e) => setUsername(e.target.value)} className="bg-zinc-950 border-zinc-700" />
              </div>
              <div>
                <Label>E-posta</Label>
                <Input value={email} onChange={(e) => setEmail(e.target.value)} className="bg-zinc-950 border-zinc-700" />
              </div>
              <div>
                <Label>Şifre</Label>
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="bg-zinc-950 border-zinc-700" />
              </div>
              <Button disabled={busy} onClick={() => wrap(() => register(username, email, password))} className="w-full bg-violet-600 hover:bg-violet-500">
                Hesap Oluştur
              </Button>
            </TabsContent>

            <TabsContent value="reset" className="space-y-3 pt-4">
              <p className="text-xs text-zinc-500">1. adım: e-postana 4 haneli PIN gönderilir. 2. adım: PIN ile yeni şifre belirle.</p>
              <div className="flex gap-2">
                <Input value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} placeholder="e-posta" className="bg-zinc-950 border-zinc-700" />
                <Button
                  variant="outline"
                  className="border-zinc-700 shrink-0"
                  onClick={async () => {
                    try {
                      await api("/api/v2/auth/forgot", { method: "POST", body: { email: resetEmail } });
                      toast.success("PIN gönderildi (hesap varsa)");
                    } catch (e: any) {
                      toast.error(e.message);
                    }
                  }}
                >
                  PIN Gönder
                </Button>
              </div>
              <Input value={pin} onChange={(e) => setPin(e.target.value)} placeholder="4 haneli PIN" className="bg-zinc-950 border-zinc-700" />
              <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="yeni şifre" className="bg-zinc-950 border-zinc-700" />
              <Button
                disabled={busy}
                className="w-full bg-violet-600 hover:bg-violet-500"
                onClick={async () => {
                  try {
                    await api("/api/v2/auth/reset", { method: "POST", body: { email: resetEmail, pin, newPassword } });
                    toast.success("Şifre güncellendi — giriş yapabilirsin");
                  } catch (e: any) {
                    toast.error(e?.data?.error || e.message);
                  }
                }}
              >
                Şifreyi Sıfırla
              </Button>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
