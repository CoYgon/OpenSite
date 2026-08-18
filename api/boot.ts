import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { HttpBindings } from "@hono/node-server";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "./router";
import { createContext } from "./context";
import { env } from "./lib/env";
import { vuln } from "./vuln/app";
import { initDb } from "./vuln/init";

const app = new Hono<{ Bindings: HttpBindings }>();

app.use(bodyLimit({ maxSize: 50 * 1024 * 1024 }));

// NovaShop laboratuvar API'si (v1/v2/internal + uploads)
app.route("/", vuln);

// Veritabanını hazırla (tablolar + örnek veri) — idempotent
initDb().catch((e) => console.error("[init] DB hazırlama hatası:", e));
app.use("/api/trpc/*", async (c) => {
  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req: c.req.raw,
    router: appRouter,
    createContext,
  });
});
// Zafiyet [MISCONFIG]: ayrıntılı hata yanıtları (stack trace dahil)
app.onError((err, c) => {
  return c.json(
    { error: err.message, stack: err.stack },
    500,
  );
});

app.all("/api/*", (c) => c.json({ error: "Not Found" }, 404));

export default app;

if (env.isProduction) {
  const { serve } = await import("@hono/node-server");
  const { serveStaticFiles } = await import("./lib/vite");
  serveStaticFiles(app);

  const port = parseInt(process.env.PORT || "3000");
  serve({ fetch: app.fetch, port }, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}
