import { useState } from "react";
import { useNavigate } from "react-router";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { api, fmtPrice } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function Cart() {
  const { items, remove, setQty, clear } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [address, setAddress] = useState("");
  const [coupon, setCoupon] = useState("");
  const [busy, setBusy] = useState(false);

  const subtotal = items.reduce((s, i) => s + i.product.price * i.qty, 0);

  const checkout = async () => {
    if (!user) {
      toast.error("Önce giriş yapmalısın");
      navigate("/login");
      return;
    }
    setBusy(true);
    try {
      const d = await api("/api/v2/orders", {
        method: "POST",
        body: {
          items: items.map((i) => ({ productId: i.product.id, qty: i.qty })),
          coupon: coupon || undefined,
          address,
        },
      });
      toast.success(`Sipariş oluşturuldu — toplam ${fmtPrice(d.total)}${d.premiumApplied ? " (premium indirimi uygulandı!)" : ""}`);
      clear();
      navigate("/orders");
    } catch (e: any) {
      toast.error(e?.data?.error || e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader><CardTitle>Sepetim</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {items.map((i) => (
            <div key={i.product.id} className="flex items-center gap-3 border-b border-zinc-800 pb-3">
              <span className="text-3xl">{i.product.emoji}</span>
              <div className="flex-1">
                <div className="font-medium text-sm">{i.product.name}</div>
                <div className="text-xs text-zinc-500">{fmtPrice(i.product.price)}</div>
              </div>
              <Input
                type="number" min={1} value={i.qty}
                onChange={(e) => setQty(i.product.id, Number(e.target.value))}
                className="w-20 bg-zinc-950 border-zinc-700"
              />
              <Button variant="ghost" size="sm" onClick={() => remove(i.product.id)} className="text-zinc-500">
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))}
          {!items.length && <p className="text-zinc-500 text-sm">Sepetin boş.</p>}

          {items.length > 0 && (
            <>
              <div className="flex justify-between font-bold pt-2">
                <span>Ara Toplam</span>
                <span className="text-violet-300">{fmtPrice(subtotal)}</span>
              </div>
              <Input value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="İndirim kuponu (ör. VIP25)" className="bg-zinc-950 border-zinc-700" />
              <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Teslimat adresi" className="bg-zinc-950 border-zinc-700" />
              <Button disabled={busy} onClick={checkout} className="w-full bg-violet-600 hover:bg-violet-500">
                Siparişi Tamamla
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
