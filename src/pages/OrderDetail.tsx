import { useEffect, useState } from "react";
import { useParams, Link } from "react-router";
import { api, fmtPrice, type Order } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ order: Order }>(`/api/v2/orders/${id}`)
      .then((d) => { setOrder(d.order); setError(null); })
      .catch((e) => { setOrder(null); setError(e?.data?.error || e.message); });
  }, [id]);

  return (
    <div className="max-w-2xl mx-auto">
      <Button variant="ghost" size="sm" asChild className="text-zinc-400 mb-4">
        <Link to="/orders"><ArrowLeft className="w-4 h-4 mr-1" /> Siparişler</Link>
      </Button>
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            Sipariş #{id}
            {order && <Badge variant="secondary">{order.status}</Badge>}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {error && <p className="text-red-400 text-sm">{error}</p>}
          {order && (
            <div className="space-y-4">
              <div className="space-y-2">
                {(order.items as any[]).map((it, i) => (
                  <div key={i} className="flex justify-between text-sm border-b border-zinc-800 pb-2">
                    <span>{it.name} × {it.qty}</span>
                    <span className="text-zinc-400">{fmtPrice(it.price * it.qty)}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between font-bold">
                <span>Toplam</span>
                <span className="text-violet-300">{fmtPrice(order.total)}</span>
              </div>
              <div className="text-sm text-zinc-500">
                <div>Teslimat: {order.address}</div>
                <div>Tarih: {new Date(order.createdAt).toLocaleString("tr-TR")}</div>
                <div className="mt-2 text-[11px] text-zinc-600">
                  API yanıtı: GET /api/v2/orders/{id}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
