import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api, fmtPrice, type Product } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { ShoppingCart } from "lucide-react";
import { toast } from "sonner";

const GRADIENTS = [
  "from-violet-600/30 to-fuchsia-600/10",
  "from-cyan-600/30 to-blue-600/10",
  "from-amber-600/30 to-orange-600/10",
  "from-emerald-600/30 to-teal-600/10",
];

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const { add } = useCart();

  useEffect(() => {
    api<{ products: Product[] }>("/api/v2/products").then((d) => setProducts(d.products));
  }, []);

  return (
    <div>
      <div className="mb-10 text-center">
        <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">
          NovaShop Teknoloji Mağazası
        </h1>
        <p className="text-zinc-400 mt-2">
          Sıradan görünen bir e-ticaret sitesi… ama 2018 sonrasının en modern zafiyetlerini barındırıyor.{" "}
          <Link to="/challenges" className="text-violet-400 underline underline-offset-4">
            Görev listesine göz at →
          </Link>
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {products.map((p, i) => (
          <Card key={p.id} className="bg-zinc-900 border-zinc-800 overflow-hidden flex flex-col">
            <div className={`h-36 flex items-center justify-center text-6xl bg-gradient-to-br ${GRADIENTS[i % GRADIENTS.length]}`}>
              {p.emoji}
            </div>
            <CardContent className="pt-4 flex-1">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold leading-snug">{p.name}</h3>
                <Badge variant="secondary" className="shrink-0 text-[10px]">{p.category}</Badge>
              </div>
              <p className="text-xs text-zinc-500 mt-2 line-clamp-2">{p.description}</p>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-lg font-bold text-violet-300">{fmtPrice(p.price)}</span>
                <span className="text-[11px] text-zinc-500">stok: {p.stock}</span>
              </div>
            </CardContent>
            <CardFooter className="gap-2">
              <Button variant="outline" size="sm" className="flex-1 border-zinc-700" asChild>
                <Link to={`/product/${p.id}`}>İncele</Link>
              </Button>
              <Button
                size="sm"
                className="bg-violet-600 hover:bg-violet-500"
                onClick={() => { add(p); toast.success(`${p.name} sepete eklendi`); }}
              >
                <ShoppingCart className="w-4 h-4" />
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
