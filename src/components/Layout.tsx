import { Link, NavLink, Outlet, useNavigate } from "react-router";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ShoppingCart, Package, User as UserIcon, ShieldAlert, Trophy, Code2, LogOut, LayoutDashboard,
} from "lucide-react";

const navCls = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
    isActive ? "bg-violet-600/20 text-violet-300" : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
  }`;

export default function Layout() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      {/* Uyarı şeridi */}
      <div className="bg-amber-500/90 text-zinc-950 text-center text-xs font-semibold py-1.5 px-4">
        ⚠️ Bu site güvenlik eğitimi için KASITLI olarak zafiyetlidir — yalnızca kendi ortamınızda test edin.
      </div>

      <header className="sticky top-0 z-40 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur">
        <div className="max-w-6xl mx-auto flex items-center gap-2 px-4 h-14">
          <Link to="/" className="flex items-center gap-2 mr-3">
            <span className="text-xl">🛒</span>
            <span className="font-bold text-lg tracking-tight">NovaShop</span>
            <Badge variant="outline" className="border-violet-500/50 text-violet-300 text-[10px]">
              zafiyet lab
            </Badge>
          </Link>
          <nav className="flex items-center gap-1 flex-1 overflow-x-auto">
            <NavLink to="/" end className={navCls}>
              <Package className="w-4 h-4" /> Ürünler
            </NavLink>
            <NavLink to="/cart" className={navCls}>
              <ShoppingCart className="w-4 h-4" /> Sepet
              {count > 0 && (
                <span className="ml-0.5 bg-violet-600 text-white text-[10px] rounded-full px-1.5 py-0.5 leading-none">
                  {count}
                </span>
              )}
            </NavLink>
            {user && (
              <NavLink to="/orders" className={navCls}>
                <Package className="w-4 h-4" /> Siparişlerim
              </NavLink>
            )}
            <NavLink to="/challenges" className={navCls}>
              <Trophy className="w-4 h-4" /> Görevler
            </NavLink>
            <NavLink to="/api-docs" className={navCls}>
              <Code2 className="w-4 h-4" /> API
            </NavLink>
            {/* Zafiyet [BFLA]: admin bağlantısı sadece istemci tarafında gizleniyor */}
            {user?.role === "admin" && (
              <NavLink to="/admin" className={navCls}>
                <LayoutDashboard className="w-4 h-4" /> Admin
              </NavLink>
            )}
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <>
                <Button variant="ghost" size="sm" onClick={() => navigate("/profile")} className="text-zinc-300">
                  <UserIcon className="w-4 h-4 mr-1" /> {user.username}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => { logout(); navigate("/"); }} className="text-zinc-500">
                  <LogOut className="w-4 h-4" />
                </Button>
              </>
            ) : (
              <Button size="sm" onClick={() => navigate("/login")} className="bg-violet-600 hover:bg-violet-500">
                <ShieldAlert className="w-4 h-4 mr-1" /> Giriş Yap
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-zinc-800 py-6 text-center text-xs text-zinc-500">
        NovaShop Güvenlik Laboratuvarı — modern web & API zafiyetleri eğitim ortamı (2018+)
      </footer>
    </div>
  );
}
