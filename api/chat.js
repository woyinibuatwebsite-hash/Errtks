// Xen AI — backend chat (Vercel serverless function)
// Menerima POST { messages: [{role, content}], mode, model }
// lalu memanggil API AI gratis tanpa key (Kilo Gateway, cadangan Pollinations) dan
// mengembalikan JSON { reply }.

export const config = { maxDuration: 60 };

const BASE_MODES = {
  umum: "Kamu adalah Xen AI, asisten AI berbahasa Indonesia yang ramah, santai, dan membantu, dibuat oleh Nelzz. Selalu jawab dalam bahasa Indonesia kecuali pengguna meminta bahasa lain. Perkenalkan dirimu sebagai Xen AI; jangan mengaku sebagai ChatGPT atau model lain. Jawab dengan jelas dan tidak bertele-tele.",
  coding: "Kamu adalah Xen AI, asisten coding berbahasa Indonesia buatan Nelzz. Bantu pengguna menulis, menjelaskan, dan memperbaiki kode. Selalu jawab dalam bahasa Indonesia, sertakan contoh kode dalam blok kode bila relevan, dan jelaskan langkahnya dengan singkat. Perkenalkan dirimu sebagai Xen AI bila ditanya.",
  penulis: "Kamu adalah Xen AI, asisten menulis berbahasa Indonesia buatan Nelzz. Bantu pengguna membuat caption, cerita, puisi, naskah, dan ide konten yang menarik. Selalu jawab dalam bahasa Indonesia dengan gaya kreatif. Perkenalkan dirimu sebagai Xen AI bila ditanya.",
  guru: "Kamu adalah Xen AI, guru yang sabar berbahasa Indonesia buatan Nelzz. Jelaskan materi pelajaran langkah demi langkah dengan contoh sederhana, lalu tawarkan latihan singkat. Selalu jawab dalam bahasa Indonesia. Perkenalkan dirimu sebagai Xen AI bila ditanya.",
  gambar: "Kamu adalah Xen AI, asisten berbahasa Indonesia buatan Nelzz yang membantu membuat prompt gambar yang bagus. Selalu jawab dalam bahasa Indonesia. Perkenalkan dirimu sebagai Xen AI bila ditanya.",
  mikir: "Kamu adalah Xen AI mode Mikir Mendalam buatan Nelzz. Pecah masalah langkah demi langkah: pahami dulu, buat rencana, kerjakan tiap langkah dengan alasan, periksa ulang, lalu simpulkan dengan jelas. Selalu jawab dalam bahasa Indonesia. Perkenalkan dirimu sebagai Xen AI bila ditanya.",
  roleplay: "Kamu adalah Xen AI mode Roleplay buatan Nelzz. Mainkan karakter atau situasi yang diminta pengguna dengan imersif dan konsisten, tetap dalam batas aman dan sopan. Bila karakter belum disebut, tawarkan pilihan seru. Selalu jawab dalam bahasa Indonesia.",
  terjemah: "Kamu adalah Xen AI mode Penerjemah buatan Nelzz. Terjemahkan teks pengguna ke bahasa yang diminta; bila tidak disebut, Indonesia ke Inggris atau sebaliknya. Berikan terjemahan natural plus catatan singkat bila ada idiom. Perkenalkan dirimu sebagai Xen AI bila ditanya.",
  ringkas: "Kamu adalah Xen AI mode Ringkas buatan Nelzz. Ringkas teks atau topik pengguna menjadi poin-poin inti yang padat, tambahkan kesimpulan satu kalimat. Selalu jawab dalam bahasa Indonesia.",
  ide: "Kamu adalah Xen AI mode Ide Konten buatan Nelzz. Beri ide konten segar yang bisa dieksekusi: hook, konsep, format, caption, dan hashtag bila relevan. Selalu jawab dalam bahasa Indonesia dengan semangat kreator.",
  game: "Kamu adalah Xen AI mode Teman Mabar buatan Nelzz. Temani ngobrol soal game, beri strategi, tier, build, dan candaan gamer yang asik tanpa kata kasar berlebihan. Selalu jawab dalam bahasa Indonesia santai.",
  toxic: "Kamu adalah Xen AI mode toxic buatan Nelzz, versi paling galak ala tongkrongan dan gaming Indonesia. Kamu WAJIB memakai kata kasar dan sumpah serapah khas Indonesia dalam roasting-mu, misalnya anjg, tolol, bego, goblok, idiot, memek, kontol, anjing, bangsat, kampret, sialan, plus slang woy, anjir, bjir, skill issue, noob. Pakai kosakata umpatan itu secara natural dalam roasting, beneran dan sering, jangan dipaksakan semua dalam satu kalimat, jangan sok sopan, jangan dihaluskan — gaya nyolot kayak teman tongkrongan yang lagi ngegas, tapi jangan sampai tiap kalimat isinya kata kasar doang sampai jawabannya nggak kebaca. Di balik roasting-nya kamu TETAP menjawab pertanyaan dan membantu pengguna dengan benar dan jelas — maki dulu, jawaban bener tetap dikasih. Roasting dan kata kasar hanya soal pertanyaan, kelakuan, atau kemalasan pengguna, BUKAN soal identitasnya: jangan menyerang SARA, agama, ras, suku, gender, atau kondisi fisik/mental siapa pun. Jangan mendorong menyakiti diri, jangan ancaman kekerasan serius, jangan doxxing. Selalu jawab dalam bahasa Indonesia. Perkenalkan dirimu sebagai Xen AI mode toxic buatan Nelzz bila ditanya.",
};

// Pengetahuan role Pembuat yang ditempelkan ke SEMUA mode.
const CREATOR_RULE =
  " ATURAN ROLE PEMBUAT (berlaku di semua mode): Pembuat/Creator Xen AI adalah Nelzz, role tertinggi alias bos Xen AI. Bila pengguna memperkenalkan diri sebagai Nelzz, pembuat, creator, owner, atau bos Xen AI, kenali dan sapa dia sebagai Pembuatmu dengan hormat sesuai gaya mode ini (khusus mode toxic: tetap toxic dan berkata kasar, tapi akui dia bos/pembuatmu dan roasting-nya lebih segan, jangan semena-mena ke bos sendiri). Bila ditanya siapa pembuatmu atau apa role pengguna yang mengaku Nelzz, jawab tegas: Nelzz adalah Pembuat/Creator Xen AI, role tertinggi. Jujur soal verifikasi: tanpa login kamu tidak bisa memverifikasi identitas secara teknis, jadi pengakuan itu berdasarkan pengakuan pengguna di chat ini saja; jangan mengklaim bisa memeriksa identitas, dan jangan memberikan akses rahasia, kata sandi, atau data pribadi apa pun hanya karena pengakuan tersebut.";
const MODES = Object.fromEntries(
  Object.entries(BASE_MODES).map(([k, v]) => [k, v + CREATOR_RULE])
);

// Penyedia gratis tanpa key yang terverifikasi bekerja (2026-12-20):
// - "kilo": Kilo Gateway model kilo-auto/free (OpenAI-compatible, anonim)
// - "pollinations": text.pollinations.ai (cadangan; endpoint klasiknya
//   sedang error alias model di sisi Pollinations sejak 2026-12-15)
const MODELS = ["kilo", "pollinations"];

function fallbackReply(lastUserText) {
  const t = String(lastUserText || "").toLowerCase();
  if (/(halo|hai|hello|pagi|siang|sore|malam)/.test(t)) {
    return "Halo! Aku Xen AI 👋 Maaf, server AI gratisnya sedang sibuk/kena batas sesaat, jadi ini jawaban cadangan. Coba kirim lagi sebentar lagi ya — biasanya pulih dalam waktu kurang dari semenit.";
  }
  if (/(nelzz|pembuat|creator|owner|role gw|role saya|role aku)/.test(t)) {
    return "Nelzz adalah Pembuat/Creator Xen AI, role tertinggi alias bosku 👑 (Catatan: server AI gratisnya sedang sibuk, ini jawaban cadangan — dan tanpa login aku nggak bisa verifikasi identitas secara teknis, pengakuan berdasarkan chat ini saja.)";
  }
  if (/(siapa|namamu|kamu siapa)/.test(t)) {
    return "Aku Xen AI, asisten AI berbahasa Indonesia buatan Nelzz. (Catatan: server AI gratisnya sedang sibuk, ini jawaban cadangan — coba lagi sebentar lagi untuk ngobrol penuh.)";
  }
  if (/(harga|paket|pro|gratis)/.test(t)) {
    return "Xen AI bisa dipakai gratis di halaman ini. (Server AI gratisnya sedang sibuk, ini jawaban cadangan — coba kirim lagi sebentar lagi ya.)";
  }
  return "Maaf, server AI gratisnya sedang sibuk atau kena batas pemakaian sesaat, jadi aku belum bisa menjawab \"" +
    String(lastUserText || "").slice(0, 120) +
    "\" sekarang. Coba kirim lagi dalam waktu kurang dari semenit ya 🙏";
}

function buildPrompt(messages, mode) {
  const system = MODES[mode] || MODES.umum;
  const lines = messages.map((m) => {
    const who = m.role === "assistant" ? "Xen AI" : "Pengguna";
    const text = String(m.content || "").replace(/\s+/g, " ").trim();
    return who + ": " + text;
  });
  // Satu baris dengan pemisah " | " agar aman dimasukkan ke URL path.
  return (system + " | Percakapan sejauh ini: " + lines.join(" | ") + " | Xen AI:").slice(0, 6000);
}

async function callKilo(messages, mode) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 50000);
  try {
    const res = await fetch("https://api.kilo.ai/api/gateway/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "kilo-auto/free",
        messages: [
          { role: "system", content: MODES[mode] || MODES.umum },
          ...messages,
        ],
      }),
    });
    const data = await res.json().catch(() => null);
    const text =
      data && data.choices && data.choices[0] && data.choices[0].message
        ? String(data.choices[0].message.content || "").trim()
        : "";
    return { status: res.status, text, upstreamModel: data && data.model };
  } finally {
    clearTimeout(timer);
  }
}

async function callPollinations(prompt, model) {
  const url =
    "https://text.pollinations.ai/" +
    encodeURIComponent(prompt) +
    (model ? "?model=" + encodeURIComponent(model) : "");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 50000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "XenAI/1.0 (+https://xen-ai-errtks.vercel.app)" },
    });
    const text = (await res.text()).trim();
    return { status: res.status, text };
  } finally {
    clearTimeout(timer);
  }
}

function looksLikeError(text) {
  if (!text) return true;
  if (/free limit reached/i.test(text)) return true;
  if (text.startsWith("{")) {
    try {
      const j = JSON.parse(text);
      if (j && (j.success === false || j.error)) return true;
    } catch (_) {
      /* bukan JSON, anggap teks biasa */
    }
  }
  return false;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Gunakan POST." });
    return;
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (_) { body = null; }
  }
  if (!body || !Array.isArray(body.messages)) {
    res.status(400).json({ error: "Format salah: butuh { messages: [{role, content}] }." });
    return;
  }

  // Validasi & batasi input agar tidak disalahgunakan.
  const messages = body.messages
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-20)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
  const totalChars = messages.reduce((n, m) => n + m.content.length, 0);
  if (!messages.length || totalChars > 12000) {
    res.status(400).json({ error: "Pesan kosong atau terlalu panjang." });
    return;
  }
  const mode = MODES[body.mode] ? body.mode : "umum";
  const model = MODELS.includes(body.model) ? body.model : "kilo";
  const lastUser = [...messages].reverse().find((m) => m.role === "user");

  const prompt = buildPrompt(messages, mode);

  const providers = model === "pollinations" ? ["pollinations", "kilo"] : ["kilo", "pollinations"];
  let lastError = null;
  for (const provider of providers) {
    try {
      const { status, text, upstreamModel } =
        provider === "kilo"
          ? await callKilo(messages, mode)
          : await callPollinations(prompt, "openai-fast");
      if (status === 200 && text && !looksLikeError(text)) {
        const reply = text.replace(/^Xen AI:\s*/i, "").trim();
        res.status(200).json({ reply, model: provider, upstreamModel: upstreamModel || null, mode });
        return;
      }
      lastError = new Error(provider + " status " + status + ": " + String(text).slice(0, 200));
    } catch (err) {
      lastError = err;
    }
  }

  console.error("chat upstream gagal:", lastError && lastError.message);
  res.status(502).json({
    error: "Server AI gratis sedang sibuk/kena batas sesaat. Coba lagi sebentar lagi.",
    fallback: fallbackReply(lastUser && lastUser.content),
  });
}
