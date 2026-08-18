import { useState } from "react";
import { CHALLENGES } from "@/lib/challenges";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Lightbulb } from "lucide-react";

const KEY = "ns_solved";
const diffColor: Record<string, string> = {
  Kolay: "bg-emerald-600/20 text-emerald-300 border-emerald-700",
  Orta: "bg-amber-600/20 text-amber-300 border-amber-700",
  Zor: "bg-red-600/20 text-red-300 border-red-700",
};

export default function Challenges() {
  const [solved, setSolved] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "[]");
    } catch {
      return [];
    }
  });
  const [openHint, setOpenHint] = useState<string | null>(null);

  const toggle = (id: string) => {
    const next = solved.includes(id) ? solved.filter((s) => s !== id) : [...solved, id];
    setSolved(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  };

  const totalPoints = CHALLENGES.filter((c) => solved.includes(c.id)).reduce((s, c) => s + c.points, 0);
  const maxPoints = CHALLENGES.reduce((s, c) => s + c.points, 0);
  const pct = Math.round((solved.length / CHALLENGES.length) * 100);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-extrabold">🏆 Hacking Görevleri</h1>
        <p className="text-zinc-400 mt-2 text-sm">
          NovaShop, 2018 sonrası modern web & API zafiyetleriyle dolu (OWASP API Security Top 10 2023 ağırlıklı).
          Her zafiyeti bul ve istismar et. Tamamladıklarını işaretle — ilerleme tarayıcında saklanır.
        </p>
        <div className="mt-4 flex items-center gap-4 max-w-md mx-auto">
          <Progress value={pct} className="flex-1" />
          <span className="text-sm text-zinc-400 whitespace-nowrap">
            {solved.length}/{CHALLENGES.length} · {totalPoints}/{maxPoints} puan
          </span>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-3">
        {CHALLENGES.map((c) => (
          <Card
            key={c.id}
            className={`bg-zinc-900 border-zinc-800 transition-opacity ${solved.includes(c.id) ? "opacity-60" : ""}`}
          >
            <CardHeader className="pb-2">
              <div className="flex items-start gap-3">
                <Checkbox
                  checked={solved.includes(c.id)}
                  onCheckedChange={() => toggle(c.id)}
                  className="mt-1"
                />
                <div className="flex-1">
                  <CardTitle className={`text-sm ${solved.includes(c.id) ? "line-through" : ""}`}>
                    {c.title}
                  </CardTitle>
                  <div className="flex gap-2 mt-2">
                    <Badge variant="outline" className="text-[10px] border-zinc-700 text-zinc-400">{c.category}</Badge>
                    <Badge variant="outline" className={`text-[10px] ${diffColor[c.difficulty]}`}>{c.difficulty}</Badge>
                    <Badge variant="outline" className="text-[10px] border-violet-700 text-violet-300">{c.points}p</Badge>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <button
                className="text-xs text-amber-400/80 flex items-center gap-1 hover:text-amber-300"
                onClick={() => setOpenHint(openHint === c.id ? null : c.id)}
              >
                <Lightbulb className="w-3.5 h-3.5" /> {openHint === c.id ? "İpucunu gizle" : "İpucu göster"}
              </button>
              {openHint === c.id && (
                <p className="text-xs text-zinc-400 mt-2 bg-zinc-950 border border-zinc-800 rounded p-2">{c.hint}</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
