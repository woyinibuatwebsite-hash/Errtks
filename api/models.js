// Daftar mode/penyedia internal Xen AI (dipakai UI).
export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") { res.setHeader("Allow", "GET"); res.status(405).json({ error: "Gunakan GET." }); return; }
  res.status(200).json({
    providers: [
      { id: "kilo", label: "Xen Cepat", model: "kilo-auto/free" },
      { id: "ovh", label: "Xen Darurat", model: "gpt-oss-20b" },
      { id: "horde", label: "Xen Komunitas", model: "ai-horde-anonymous" },
      { id: "pollinations", label: "Xen Cadangan", model: "openai-fast" },
    ],
    modes: ["umum","coding","penulis","guru","gambar","mikir","roleplay","terjemah","ringkas","ide","game","sehat","bisnis","musik","cerita","toxic"],
  });
}
