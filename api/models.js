// Daftar mode/penyedia internal Xen AI (dipakai UI).
export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    providers: [
      { id: "kilo", label: "Xen Cepat", model: "kilo-auto/free" },
      { id: "pollinations", label: "Xen Cadangan", model: "openai-fast" },
    ],
    modes: ["umum","coding","penulis","guru","gambar","mikir","roleplay","terjemah","ringkas","ide","game","toxic"],
  });
}
