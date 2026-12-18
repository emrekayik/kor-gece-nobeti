const $ = (id) => document.getElementById(id);
const note = (text) => ($("netStatus").textContent = text);
const online = location.protocol.startsWith("http");
const post = async (path, obj) => {
  if (!online) throw Error("Sunucu için bun run online ile başlat.");
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(obj),
  });
  if (!res.ok) throw Error("KOR sunucusuna erişilemiyor.");
  return res.json();
};
const hex = (a) =>
  Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
async function sync(write) {
  const password = $("saveKey").value;
  if (password.length < 16 || !crypto.subtle)
    throw Error("HTTPS veya localhost ve en az 16 karakter gerekli.");
  const enc = new TextEncoder();
  const base = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bytes = new Uint8Array(
    await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        hash: "SHA-256",
        salt: enc.encode("kor-save-1"),
        iterations: 600000,
      },
      base,
      512,
    ),
  );
  const id = hex(bytes.slice(0, 32)),
    key = await crypto.subtle.importKey(
      "raw",
      bytes.slice(32),
      "AES-GCM",
      false,
      ["encrypt", "decrypt"],
    );
  const names = ["kor.profile", "kor.preferences", "kor.run"];
  if (write) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = enc.encode(
      JSON.stringify(names.map((k) => localStorage.getItem(k))),
    );
    const encrypted = new Uint8Array(
      await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, data),
    );
    await post("/save", {
      id,
      blob: btoa(
        Array.from([...iv, ...encrypted], (b) => String.fromCharCode(b)).join(
          "",
        ),
      ),
    });
    note("Şifreli kayıt yüklendi.");
  } else {
    const record = await post("/save", { id });
    if (!record) throw Error("Kayıt bulunamadı.");
    const data = Uint8Array.from(atob(record.blob), (s) => s.charCodeAt(0));
    const clear = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: data.slice(0, 12) },
      key,
      data.slice(12),
    );
    const values = JSON.parse(new TextDecoder().decode(clear));
    if (!confirm("Yerel kaydın yerine sunucu kaydı yüklensin mi?")) return;
    names.forEach((k, i) =>
      values[i]
        ? localStorage.setItem(k, values[i])
        : localStorage.removeItem(k),
    );
    location.reload();
  }
}
export function services() {
  const modal = $("net");
  window.services = () => {
    modal.showModal();
    note(
      online
        ? ""
        : "Çevrim içi özellikler için proje klasöründe bun run online çalıştır.",
    );
  };
  $("closeNet").onclick = () => modal.close();
  $("upload").onclick = () => sync(true).catch((e) => note(e.message));
  $("download").onclick = () => sync(false).catch((e) => note(e.message));
  $("board").onclick = () =>
    post("/board", {})
      .then((rows) =>
        note(
          rows
            .map((r, i) => i + 1 + ".   " + r.player + "   ·   " + r.value)
            .join("\n") || "Bu hafta henüz skor yok.",
        ),
      )
      .catch((e) => note(e.message));
  window.scoreRun = (level, kills, mod) => {
    if (!online || mod) return;
    try {
      const player =
        localStorage.getItem("kor.alias") ||
        hex(crypto.getRandomValues(new Uint8Array(4)));
      localStorage.setItem("kor.alias", player);
      post("/board", { player, value: level * 100 + kills * 10 }).catch(
        () => {},
      );
    } catch {}
  };
  const net = (window.coop = {
    send(obj) {
      if (net.socket?.readyState === 1 && net.socket.bufferedAmount < 65536)
        net.socket.send(JSON.stringify(obj));
    },
  });
  function connect(host) {
    if (!online) return note("Sunucu için bun run online ile başlat.");
    net.socket?.close();
    const socket = (net.socket = new WebSocket(
      (location.protocol === "https:" ? "wss://" : "ws://") +
        location.host +
        "/room",
    ));
    socket.onopen = () =>
      net.send(host ? { host: true } : { join: $("roomKey").value.trim() });
    socket.onmessage = (e) => {
      if (socket !== net.socket) return;
      const m = JSON.parse(e.data);
      if (m.error) return note("Oda bulunamadı veya dolu.");
      if (m.code) {
        note("Oda kodu   " + m.code + "   ·   Geri dön ve sefer başlat.");
        net.host = true;
      }
      if (m.ready) {
        net.ready = true;
        note("İkinci oyuncu bağlandı. Sefer başlat.");
      }
      if (m.left) {
        net.ready = false;
        net.input = null;
      }
      if (m.guest) {
        net.guest = true;
        modal.close();
        net.enter();
      }
      if (m.frame && net.guest) {
        const f = m.frame;
        const tuple = (v, n) =>
          Array.isArray(v) &&
          v.length === n &&
          v.every((x) => Number.isFinite(x) && Math.abs(x) < 1e8);
        if (!f.playing) net.frame = null;
        else if (
          Number.isInteger(f.id) &&
          f.id >= 0 &&
          f.id < 6 &&
          tuple(f.player, 3) &&
          tuple(f.buddy, 2) &&
          Array.isArray(f.foes) &&
          f.foes.length <= 60 &&
          f.foes.every(
            (a) =>
              Array.isArray(a) &&
              a.length === 9 &&
              Number.isInteger(a[0]) &&
              tuple(a.slice(2, 7), 5) &&
              Number.isInteger(a[8]) &&
              a[8] >= -1 &&
              a[8] <= 2,
          )
        )
          net.frame = f;
      }
      if (m.input) {
        net.input = m.input;
        net.at = performance.now();
      }
    };
    socket.onclose = () => {
      if (socket !== net.socket) return;
      net.ready = net.host = false;
      net.frame = net.input = null;
      if (net.guest) {
        net.guest = false;
        net.exit();
      }
      note("Bağlantı kapandı.");
    };
  }
  $("hostRoom").onclick = () => connect(true);
  $("joinRoom").onclick = () => connect(false);
  $("leave").onclick = () => net.socket?.close();
}
