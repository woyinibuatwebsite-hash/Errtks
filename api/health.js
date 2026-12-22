// Status internal Xen AI untuk indikator online di UI.
export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    ok: true,
    service: "Xen AI",
    creator: "Nelzz",
    version: "anime-bugfix100",
    time: new Date().toISOString(),
    modes: ["umum","coding","penulis","guru","gambar","mikir","roleplay","terjemah","ringkas","ide","game","sehat","bisnis","musik","cerita","toxic"],
  });
}
