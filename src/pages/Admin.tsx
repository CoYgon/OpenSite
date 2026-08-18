import { useEffect, useState } from "react";
import { api, fmtPrice, type User } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";

export default function Admin() {
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [vault, setVault] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const [s, u] = await Promise.all([
        api("/api/v2/admin/stats"),
        api<{ users: User[] }>("/api/v2/admin/users"),
      ]);
      setStats(s);
      setUsers(u.users);
      setError(null);
    } catch (e: any) {
      setError(e?.data?.error || e.message);
    }
    api("/api/v2/admin/vault").then(setVault).catch(() => setVault(null));
  };

  useEffect(() => {
    load();
  }, []);

  const del = async (id: number) => {
    try {
      await api(`/api/v2/admin/users/${id}`, { method: "DELETE" });
      toast.success("Kullanıcı silindi");
      load();
    } catch (e: any) {
      toast.error(e?.data?.error || e.message);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">Yönetim Paneli</h1>
      {error && <p className="text-red-400 text-sm">{error}</p>}
      <Tabs defaultValue="stats">
        <TabsList className="bg-zinc-900">
          <TabsTrigger value="stats">İstatistikler</TabsTrigger>
          <TabsTrigger value="users">Kullanıcılar</TabsTrigger>
          <TabsTrigger value="vault">Kasa</TabsTrigger>
        </TabsList>

        <TabsContent value="stats">
          <div className="grid grid-cols-3 gap-4 mt-4">
            {[
              { label: "Kullanıcı", value: stats?.userCount ?? "—" },
              { label: "Sipariş", value: stats?.orderCount ?? "—" },
              { label: "Ciro", value: stats ? fmtPrice(stats.revenue) : "—" },
            ].map((s) => (
              <Card key={s.label} className="bg-zinc-900 border-zinc-800">
                <CardContent className="pt-6 text-center">
                  <div className="text-3xl font-extrabold text-violet-300">{s.value}</div>
                  <div className="text-xs text-zinc-500 mt-1">{s.label}</div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="users">
          <Card className="bg-zinc-900 border-zinc-800 mt-4">
            <CardContent className="pt-4">
              <Table>
                <TableHeader>
                  <TableRow className="border-zinc-800">
                    <TableHead>ID</TableHead><TableHead>Kullanıcı</TableHead>
                    <TableHead>E-posta</TableHead><TableHead>Rol</TableHead>
                    <TableHead>Bakiye</TableHead><TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => (
                    <TableRow key={u.id} className="border-zinc-800">
                      <TableCell>{u.id}</TableCell>
                      <TableCell>{u.username}</TableCell>
                      <TableCell className="text-zinc-400">{u.email}</TableCell>
                      <TableCell>{u.role}</TableCell>
                      <TableCell>{fmtPrice(u.balance)}</TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" className="text-red-400" onClick={() => del(u.id)}>
                          Sil
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="vault">
          <Card className="bg-zinc-900 border-zinc-800 mt-4">
            <CardHeader>
              <CardTitle className="text-base">Şirket Kasası</CardTitle>
              <CardDescription className="text-zinc-500">Yalnızca gerçek yöneticiler görebilir.</CardDescription>
            </CardHeader>
            <CardContent>
              {vault ? (
                <pre className="text-xs bg-zinc-950 border border-zinc-800 rounded p-3 overflow-x-auto text-emerald-300">
                  {JSON.stringify(vault, null, 2)}
                </pre>
              ) : (
                <p className="text-zinc-500 text-sm">Erişim yok — 403.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
