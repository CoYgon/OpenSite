import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Product } from "./api";

export interface CartItem {
  product: Product;
  qty: number;
}

interface CartCtx {
  items: CartItem[];
  add: (p: Product, qty?: number) => void;
  remove: (productId: number) => void;
  setQty: (productId: number, qty: number) => void;
  clear: () => void;
  count: number;
}

const Ctx = createContext<CartCtx>(null as any);
export const useCart = () => useContext(Ctx);
const KEY = "ns_cart";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(items));
  }, [items]);

  const add = (p: Product, qty = 1) =>
    setItems((prev) => {
      const ex = prev.find((i) => i.product.id === p.id);
      if (ex) return prev.map((i) => (i.product.id === p.id ? { ...i, qty: i.qty + qty } : i));
      return [...prev, { product: p, qty }];
    });

  const remove = (productId: number) => setItems((prev) => prev.filter((i) => i.product.id !== productId));
  const setQty = (productId: number, qty: number) =>
    setItems((prev) => prev.map((i) => (i.product.id === productId ? { ...i, qty: Math.max(1, qty) } : i)));
  const clear = () => setItems([]);

  return (
    <Ctx.Provider value={{ items, add, remove, setQty, clear, count: items.reduce((s, i) => s + i.qty, 0) }}>
      {children}
    </Ctx.Provider>
  );
}
