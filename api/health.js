// Status internal Xen AI untuk indikator online di UI.
export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") { res.setHeader("Allow", "GET"); res.status(405).json({ error: "Gunakan GET." }); return; }
  res.status(200).json({
    ok: true,
    service: "Xen AI",
    creator: "Nelzz",
    version: "premium200",
    time: new Date().toISOString(),
    modes: ["umum","coding","penulis","guru","gambar","mikir","roleplay","terjemah","ringkas","ide","game","sehat","bisnis","musik","cerita","toxic"],
  });
}
