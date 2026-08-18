import { useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router";
import { api, fmtPrice, type Product } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Star, ShoppingCart, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

interface Review {
  id: number;
  rating: number;
  comment: string;
  createdAt: string;
  author: { username: string } | null;
}

export default function ProductDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { add } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState(5);
  const bannerRef = useRef<HTMLDivElement>(null);

  const load = () => {
    api<{ product: Product }>(`/api/v2/products/${id}`).then((d) => setProduct(d.product)).catch(() => {});
    api<{ reviews: Review[] }>(`/api/v2/products/${id}/reviews`).then((d) => setReviews(d.reviews)).catch(() => {});
  };
  useEffect(load, [id]);

  // ⚠️ Zafiyet [DOM-XSS]: kampanya banner'ı postMessage ile güncelleniyor —
  // origin kontrolü YOK ve gelen HTML doğrudan innerHTML'e yazılıyor.
  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (e.data && e.data.type === "promo") {
        if (bannerRef.current) bannerRef.current.innerHTML = e.data.html;
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  if (!product) return <p className="text-zinc-500">Yükleniyor…</p>;

  const submitReview = async () => {
    try {
      await api(`/api/v2/products/${id}/reviews`, { method: "POST", body: { rating, comment } });
      toast.success("Yorumun eklendi");
      setComment("");
      load();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  return (
    <div>
      <Button variant="ghost" size="sm" asChild className="text-zinc-400 mb-4">
        <Link to="/"><ArrowLeft className="w-4 h-4 mr-1" /> Ürünlere dön</Link>
      </Button>

      {/* Kampanya banner'ı (postMessage hedefi) */}
      <div
        ref={bannerRef}
        className="mb-6 rounded-lg border border-dashed border-zinc-700 bg-zinc-900/50 px-4 py-3 text-sm text-zinc-400"
      >
        🎉 Kampanya: VIP25 koduyla %25 indirim!
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <div className="rounded-xl bg-gradient-to-br from-violet-600/20 to-cyan-600/10 h-72 flex items-center justify-center text-9xl">
          {product.emoji}
        </div>
        <div>
          <Badge variant="secondary">{product.category}</Badge>
          <h1 className="text-3xl font-bold mt-2">{product.name}</h1>
          <p className="text-zinc-400 mt-3">{product.description}</p>
          <div className="mt-6 flex items-center gap-4">
            <span className="text-3xl font-extrabold text-violet-300">{fmtPrice(product.price)}</span>
            <span className="text-sm text-zinc-500">stok: {product.stock}</span>
          </div>
          <Button
            className="mt-6 bg-violet-600 hover:bg-violet-500"
            onClick={() => { add(product); toast.success("Sepete eklendi"); }}
          >
            <ShoppingCart className="w-4 h-4 mr-2" /> Sepete Ekle
          </Button>
        </div>
      </div>

      <Card className="mt-10 bg-zinc-900 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-lg">Kullanıcı Yorumları ({reviews.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {reviews.map((r) => (
            <div key={r.id} className="border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-semibold text-violet-300">{r.author?.username ?? "anonim"}</span>
                <span className="flex text-amber-400">
                  {Array.from({ length: r.rating }).map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-current" />
                  ))}
                </span>
              </div>
              <p className="text-sm text-zinc-300 mt-1">{r.comment}</p>
            </div>
          ))}
          {user ? (
            <div className="pt-2 space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <span>Puanın:</span>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} onClick={() => setRating(n)}>
                    <Star className={`w-5 h-5 ${n <= rating ? "text-amber-400 fill-current" : "text-zinc-600"}`} />
                  </button>
                ))}
              </div>
              <Textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Yorumunu yaz…"
                className="bg-zinc-950 border-zinc-700"
              />
              <Button size="sm" onClick={submitReview} className="bg-violet-600 hover:bg-violet-500">
                Yorumu Gönder
              </Button>
            </div>
          ) : (
            <p className="text-sm text-zinc-500">
              Yorum yapmak için <Link to="/login" className="text-violet-400 underline">giriş yap</Link>.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
