import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api, fmtPrice, type Order } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  useEffect(() => {
    api<{ orders: Order[] }>("/api/v2/orders").then((d) => setOrders(d.orders)).catch(() => {});
  }, []);

  return (
    <div className="max-w-3xl mx-auto">
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle>Siparişlerim</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="border-zinc-800">
                <TableHead>No</TableHead>
                <TableHead>Tutar</TableHead>
                <TableHead>Durum</TableHead>
                <TableHead>Tarih</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((o) => (
                <TableRow key={o.id} className="border-zinc-800">
                  <TableCell>
                    <Link to={`/orders/${o.id}`} className="text-violet-400 underline underline-offset-4">
                      #{o.id}
                    </Link>
                  </TableCell>
                  <TableCell>{fmtPrice(o.total)}</TableCell>
                  <TableCell><Badge variant="secondary">{o.status}</Badge></TableCell>
                  <TableCell className="text-zinc-500 text-xs">
                    {new Date(o.createdAt).toLocaleString("tr-TR")}
                  </TableCell>
                </TableRow>
              ))}
              {!orders.length && (
                <TableRow className="border-zinc-800">
                  <TableCell colSpan={4} className="text-center text-zinc-500">Henüz siparişin yok.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
