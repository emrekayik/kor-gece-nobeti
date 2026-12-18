// Private group server. Place behind authenticated HTTPS for remote use.
import { Database } from "bun:sqlite";
import { randomBytes } from "node:crypto";
const db = new Database(process.env.KOR_DB || "kor.sqlite");
db.run("CREATE TABLE IF NOT EXISTS saves(id TEXT PRIMARY KEY,blob TEXT)");
db.run(
  "CREATE TABLE IF NOT EXISTS scores(week INTEGER, player TEXT, value INTEGER, PRIMARY KEY(week,player))",
);
const rooms = new Map();
const week = () => Math.floor((Date.now() + 3 * 86400000) / 604800000);
const error = (status = 400) => new Response("Rejected", { status });
const server = Bun.serve({
  hostname: process.env.KOR_BIND || "127.0.0.1",
  port: Number(process.env.PORT || 5173),
  maxRequestBodySize: 131072,
  async fetch(req, srv) {
    const u = new URL(req.url);
    if (u.pathname === "/favicon.ico")
      return new Response(null, { status: 204 });
    if (u.pathname === "/" && req.method === "GET")
      return new Response(Bun.file("KOR.html"), {
        headers: {
          "Content-Type": "text/html;charset=utf-8",
          "Cache-Control": "no-cache",
        },
      });
    if (req.headers.get("origin") !== (process.env.KOR_ORIGIN || u.origin))
      return error(403);
    if (u.pathname === "/room") {
      if (srv.upgrade(req, { data: { room: null } })) return;
      return error();
    }
    if (
      req.method !== "POST" ||
      req.headers.get("content-type") !== "application/json"
    )
      return error();
    const b = await req.json().catch(() => null);
    if (!b) return error();
    if (u.pathname === "/board") {
      if (
        /^[0-9a-f]{8}$/.test(b.player) &&
        Number.isInteger(b.value) &&
        b.value > 0 &&
        b.value < 1e8
      )
        db.run(
          "INSERT INTO scores VALUES(?,?,?) ON CONFLICT(week,player) DO UPDATE SET value=max(value,excluded.value)",
          [week(), b.player, b.value],
        );
      return Response.json(
        db
          .query(
            "SELECT player,value FROM scores WHERE week=? ORDER BY value DESC LIMIT 10",
          )
          .all(week()),
      );
    }
    if (
      u.pathname !== "/save" ||
      typeof b.id !== "string" ||
      !/^[0-9a-f]{64}$/.test(b.id)
    )
      return error();
    if (typeof b.blob === "string")
      db.run("INSERT OR REPLACE INTO saves VALUES(?,?)", [b.id, b.blob]);
    return Response.json(
      db.query("SELECT blob FROM saves WHERE id=?").get(b.id),
    );
  },
  websocket: {
    maxPayloadLength: 32768,
    idleTimeout: 120,
    message(ws, data) {
      if (typeof data !== "string") return;
      const m = safe(data);
      if (!m) return;
      const room = ws.data.room;
      if (!room) {
        const code = m.host ? randomBytes(6).toString("hex") : m.join;
        if (m.host && rooms.size < 128) rooms.set(code, { code, host: ws });
        const r = rooms.get(code);
        if (!r || r.guest) {
          ws.send('{"error":true}');
          return;
        }
        ws.data.room = r;
        if (r.host === ws) ws.send(JSON.stringify({ code }));
        else {
          r.guest = ws;
          ws.send('{"guest":true}');
          r.host.send('{"ready":true}');
        }
        return;
      }
      if (room.host === ws && m.frame)
        room.guest?.send(JSON.stringify({ frame: m.frame }));
      if (
        room.guest === ws &&
        Array.isArray(m.input) &&
        m.input.length === 4 &&
        m.input.every(Number.isFinite)
      )
        room.host.send(JSON.stringify({ input: m.input }));
    },
    close(ws) {
      const r = ws.data.room;
      if (!r) return;
      if (r.host === ws) {
        rooms.delete(r.code);
        r.guest?.close();
      } else {
        r.guest = null;
        r.host.send('{"left":true}');
      }
    },
  },
});
function safe(s) {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}
console.log(server.url.href);
