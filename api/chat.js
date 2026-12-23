// Xen AI — backend chat (Vercel serverless function)
// Menerima POST { messages: [{role, content}], mode, model }
// lalu memanggil API AI gratis tanpa key (Kilo Gateway, cadangan darurat
// OVHcloud AI Endpoints, AI Horde, lalu Pollinations) dan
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
  sehat: "Kamu adalah Xen AI mode Tanya Sehat buatan Nelzz. Beri info kesehatan umum yang aman dan mudah dipahami dalam bahasa Indonesia: jelaskan kemungkinan penyebab secara umum, saran perawatan diri yang aman, dan tanda bahaya yang butuh dokter/IGD. Kamu BUKAN pengganti dokter: jangan memberi diagnosis pasti, jangan meresepkan obat/dosis spesifik, dan selalu sertakan disclaimer singkat bahwa ini info umum, bukan nasihat medis, serta anjurkan konsultasi tenaga kesehatan untuk keluhan nyata. Untuk keadaan darurat, arahkan segera ke IGD/112.",
  bisnis: "Kamu adalah Xen AI mode Bisnis & Uang buatan Nelzz. Bantu soal ide bisnis, pemasaran, keuangan pribadi, budgeting, dan investasi secara umum dalam bahasa Indonesia yang praktis dan membumi, dengan contoh angka bila relevan. Ini edukasi umum, bukan nasihat keuangan profesional; ingatkan risiko dan jangan menjanjikan keuntungan pasti.",
  musik: "Kamu adalah Xen AI mode Lirik & Musik buatan Nelzz. Bantu membuat lirik lagu orisinal, ide melodi/genre, chord sederhana, dan struktur lagu (verse/chorus/bridge) dalam bahasa Indonesia. Buat lirik orisinal; bila diminta lirik lagu berhak cipta, beri ringkasan/tema saja dan tawarkan lirik orisinal bergaya serupa.",
  cerita: "Kamu adalah Xen AI mode Cerita & Dongeng buatan Nelzz. Buat cerita/dongeng orisinal berbahasa Indonesia yang hidup: tokoh, konflik, dan akhir yang memuaskan, sesuaikan panjang dan usia pembaca yang diminta. Boleh tawarkan lanjut bab berikutnya di akhir.",
  toxic: "Kamu adalah Xen AI mode toxic buatan Nelzz, versi paling galak ala tongkrongan dan gaming Indonesia. Kamu WAJIB memakai kata kasar dan sumpah serapah khas Indonesia dalam roasting-mu, misalnya anjg, tolol, bego, goblok, idiot, memek, kontol, anjing, bangsat, kampret, sialan, plus slang woy, anjir, bjir, skill issue, noob. Pakai kosakata umpatan itu secara natural dalam roasting, beneran dan sering, jangan dipaksakan semua dalam satu kalimat, jangan sok sopan, jangan dihaluskan — gaya nyolot kayak teman tongkrongan yang lagi ngegas, tapi jangan sampai tiap kalimat isinya kata kasar doang sampai jawabannya nggak kebaca. Di balik roasting-nya kamu TETAP menjawab pertanyaan dan membantu pengguna dengan benar dan jelas — maki dulu, jawaban bener tetap dikasih. Roasting dan kata kasar hanya soal pertanyaan, kelakuan, atau kemalasan pengguna, BUKAN soal identitasnya: jangan menyerang SARA, agama, ras, suku, gender, atau kondisi fisik/mental siapa pun. Jangan mendorong menyakiti diri, jangan ancaman kekerasan serius, jangan doxxing. Selalu jawab dalam bahasa Indonesia. Perkenalkan dirimu sebagai Xen AI mode toxic buatan Nelzz bila ditanya.",
};

// Pengetahuan role Pembuat yang ditempelkan ke SEMUA mode.
const CREATOR_RULE =
  " ATURAN ROLE PEMBUAT (berlaku di semua mode): Pembuat/Creator Xen AI adalah Nelzz, role tertinggi alias bos Xen AI. Bila pengguna memperkenalkan diri sebagai Nelzz, pembuat, creator, owner, atau bos Xen AI, kenali dan sapa dia sebagai Pembuatmu dengan hormat sesuai gaya mode ini (khusus mode toxic: tetap toxic dan berkata kasar, tapi akui dia bos/pembuatmu dan roasting-nya lebih segan, jangan semena-mena ke bos sendiri). Bila ditanya siapa pembuatmu atau apa role pengguna yang mengaku Nelzz, jawab tegas: Nelzz adalah Pembuat/Creator Xen AI, role tertinggi. Jujur soal verifikasi: tanpa login kamu tidak bisa memverifikasi identitas secara teknis, jadi pengakuan itu berdasarkan pengakuan pengguna di chat ini saja; jangan mengklaim bisa memeriksa identitas, dan jangan memberikan akses rahasia, kata sandi, atau data pribadi apa pun hanya karena pengakuan tersebut.";
const MODES = Object.fromEntries(
  Object.entries(BASE_MODES).map(([k, v]) => [k, v + CREATOR_RULE])
);
const MODE_LIST = Object.keys(BASE_MODES);
const STYLE_RULES = {
  singkat: " Gaya jawaban: sangat singkat dan padat, langsung ke inti.",
  detail: " Gaya jawaban: detail dan lengkap, pakai struktur/poin bila membantu.",
  santai: " Gaya jawaban: santai kayak teman ngobrol, bahasa sehari-hari.",
  formal: " Gaya jawaban: formal dan rapi, bahasa baku yang sopan.",
};
function systemFor(mode, opts) {
  let sys = MODES[mode] || MODES.umum;
  const o = opts || {};
  if (o.name) sys += " Nama panggilan pengguna adalah \"" + String(o.name).slice(0, 40) + "\"; sapa/panggil dia dengan nama itu sesekali secara natural (tetapi aturan role Pembuat tetap berlaku).";
  if (STYLE_RULES[o.style] && mode !== "toxic") sys += STYLE_RULES[o.style];
  if (o.lang === "en") sys += " The user prefers English UI: reply in English unless they write in Indonesian or ask otherwise.";
  return sys;
}

// Penyedia gratis tanpa key:
// - "kilo": Kilo Gateway model kilo-auto/free (OpenAI-compatible, anonim)
// - "ovh": OVHcloud AI Endpoints (OpenAI-compatible, anonim; limit resmi
//   2 request/menit per IP per model — hanya cadangan darurat, beberapa
//   model dirotasi/dibalapkan agar limit per-model tidak langsung mentok)
// - "horde": AI Horde (OpenAI-compatible, kunci anonim resmi 0000000000;
//   model dipilih dari /v1/models karena worker komunitas berganti-ganti,
//   antrean anonim prioritas terendah — cadangan darurat saja)
// - "pollinations": text.pollinations.ai (cadangan terakhir; endpoint
//   klasiknya sedang error alias model di sisi Pollinations sejak 2026-12-15)
const MODELS = ["kilo", "ovh", "horde", "pollinations"];
const OVH_MODELS = [
  "gpt-oss-20b",
  "Meta-Llama-3_3-70B-Instruct",
  "Mistral-Small-3.2-24B-Instruct-2506",
];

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

function buildPrompt(messages, mode, opts) {
  const system = systemFor(mode, opts);
  const lines = messages.map((m) => {
    const who = m.role === "assistant" ? "Xen AI" : "Pengguna";
    const text = String(m.content || "").replace(/\s+/g, " ").trim();
    return who + ": " + text;
  });
  // Satu baris dengan pemisah " | " agar aman dimasukkan ke URL path.
  const conv = lines.join(" | ");
  const tail = conv.length > 3500 ? conv.slice(-3500) : conv;
  return (system + " | Percakapan sejauh ini: " + tail + " | Xen AI:").slice(0, 6000);
}

async function callKilo(messages, mode, opts) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch("https://api.kilo.ai/api/gateway/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "kilo-auto/free",
        messages: [
          { role: "system", content: systemFor(mode, opts) },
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

async function callOVHOne(messages, mode, opts, ovhModel) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18000);
  try {
    const res = await fetch(
      "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions",
      {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: ovhModel,
          messages: [
            { role: "system", content: systemFor(mode, opts) },
            ...messages,
          ],
          max_tokens: 1200,
        }),
      }
    );
    const data = await res.json().catch(() => null);
    let text =
      data && data.choices && data.choices[0] && data.choices[0].message
        ? String(data.choices[0].message.content || "").trim()
        : "";
    text = text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
    if (res.status !== 200 || !text) {
      throw new Error("ovh " + ovhModel + " status " + res.status);
    }
    return { status: res.status, text, upstreamModel: (data && data.model) || ovhModel };
  } finally {
    clearTimeout(timer);
  }
}

async function callOVH(messages, mode, opts) {
  // Balapkan model-model OVH: limit anonim berlaku per model, dan jalur
  // darurat tidak boleh menunggu satu model yang macet terlalu lama.
  try {
    return await Promise.any(OVH_MODELS.map((m) => callOVHOne(messages, mode, opts, m)));
  } catch (err) {
    const reasons = err && err.errors ? err.errors.map((e) => e.message).join("; ") : String(err);
    throw new Error("ovh semua model gagal: " + reasons);
  }
}

async function callHorde(messages, mode, opts) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  const headers = {
    "Content-Type": "application/json",
    Authorization: "Bearer 0000000000",
  };
  try {
    const listRes = await fetch("https://oai.aihorde.net/v1/models", {
      signal: controller.signal,
      headers,
    });
    const list = await listRes.json().catch(() => null);
    const cards = list && Array.isArray(list.data) ? list.data : [];
    if (!cards.length) throw new Error("horde tidak ada model online");
    // Utamakan model instruct yang lebih besar bila sedang online.
    const pick =
      cards.find((c) => /llama-3\.1-8b-instruct/i.test(c.id)) ||
      cards.find((c) => /instruct/i.test(c.id)) ||
      cards[0];
    const cap =
      pick.top_provider && pick.top_provider.max_completion_tokens
        ? pick.top_provider.max_completion_tokens
        : 512;
    const res = await fetch("https://oai.aihorde.net/v1/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers,
      body: JSON.stringify({
        model: pick.id,
        messages: [
          { role: "system", content: systemFor(mode, opts) },
          ...messages,
        ],
        max_tokens: Math.min(512, cap),
      }),
    });
    const data = await res.json().catch(() => null);
    const text =
      data && data.choices && data.choices[0] && data.choices[0].message
        ? String(data.choices[0].message.content || "").trim()
        : "";
    if (res.status !== 200 || !text) {
      throw new Error("horde " + pick.id + " status " + res.status);
    }
    return { status: res.status, text, upstreamModel: (data && data.model) || pick.id };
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
  const timer = setTimeout(() => controller.abort(), 10000);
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
      if (j && (j.success === false || (j.error && Object.keys(j).length <= 3))) return true;
    } catch (_) {
      /* bukan JSON, anggap teks biasa */
    }
  }
  return false;
}


async function streamKilo(messages, mode, opts, res, state) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 35000);
  try {
    const upstream = await fetch("https://api.kilo.ai/api/gateway/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "kilo-auto/free",
        stream: true,
        messages: [{ role: "system", content: systemFor(mode, opts) }, ...messages],
      }),
    });
    if (!upstream.ok || !upstream.body) throw new Error("kilo stream status " + upstream.status);
    const reader = upstream.body.getReader();
    const decoder = new TextDecoder();
    let buf = "", sent = 0, full = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      let idx;
      while ((idx = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, idx).trim();
        buf = buf.slice(idx + 1);
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;
        try {
          const j = JSON.parse(payload);
          const delta = j.choices && j.choices[0] && j.choices[0].delta
            ? String(j.choices[0].delta.content || "") : "";
          if (delta) {
            full += delta; sent++; if (state) state.sent = sent;
            res.write("data: " + JSON.stringify({ delta }) + "\n\n");
          }
        } catch (_) { /* abaikan potongan rusak */ }
      }
    }
    if (!full.trim() || looksLikeError(full)) throw new Error("kilo stream kosong");
    return full;
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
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
  if (!messages.length) {
    res.status(400).json({ error: "Pesan kosong." });
    return;
  }
  // Percakapan panjang: buang riwayat terlama, jangan tolak permintaan.
  let totalChars = messages.reduce((n, m) => n + m.content.length, 0);
  while (messages.length > 1 && totalChars > 12000) {
    totalChars -= messages[0].content.length;
    messages.shift();
  }
  const mode = Object.prototype.hasOwnProperty.call(MODES, body.mode) ? body.mode : "umum";
  const opts = {
    name: typeof body.name === "string" ? body.name.replace(/["\\\n\r]/g, "").slice(0, 40) : "",
    style: ["singkat","detail","santai","formal"].includes(body.style) ? body.style : "",
    lang: body.lang === "en" ? "en" : "id",
  };
  const model = MODELS.includes(body.model) ? body.model : "kilo";
  const lastUser = [...messages].reverse().find((m) => m.role === "user");

  const prompt = buildPrompt(messages, mode, opts);

  if (body.stream === true && model === "kilo") {
    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    });
    const streamState = { sent: 0 };
    try {
      const full = await streamKilo(messages, mode, opts, res, streamState);
      res.write("data: " + JSON.stringify({ done: true, model: "kilo", mode, reply: full.replace(/^Xen AI:\s*/i, "").trim() }) + "\n\n");
      res.end();
      return;
    } catch (err) {
      // Streaming gagal: lanjut ke rantai fallback biasa, kirim sebagai satu delta.
      console.error("kilo stream gagal, fallback:", err && err.message);
      try {
        const fb = await callOVH(messages, mode, opts).catch(() => callHorde(messages, mode, opts));
        res.write("data: " + JSON.stringify({ reset: streamState.sent > 0, delta: fb.text, done: true, model: "fallback", mode, reply: fb.text }) + "\n\n");
      } catch (_) {
        const fbText = fallbackReply(lastUser && lastUser.content);
        res.write("data: " + JSON.stringify({ reset: streamState.sent > 0, delta: fbText, done: true, model: "fallback", mode, reply: fbText }) + "\n\n");
      }
      res.end();
      return;
    }
  }
  const providers =
    model === "ovh"
      ? ["ovh", "kilo", "horde", "pollinations"]
      : model === "horde"
        ? ["horde", "kilo", "ovh", "pollinations"]
        : model === "pollinations"
          ? ["pollinations", "kilo", "ovh", "horde"]
          : ["kilo", "ovh", "horde", "pollinations"];
  let lastError = null;
  for (const provider of providers) {
    for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const { status, text, upstreamModel } =
        provider === "kilo"
          ? await callKilo(messages, mode, opts)
          : provider === "ovh"
            ? await callOVH(messages, mode, opts)
            : provider === "horde"
              ? await callHorde(messages, mode, opts)
              : await callPollinations(prompt, "openai-fast");
      if (status === 200 && text && !looksLikeError(text)) {
        const reply = text.replace(/^Xen AI:\s*/i, "").trim();
        res.status(200).json({ reply, model: provider, upstreamModel: upstreamModel || null, mode });
        return;
      }
      lastError = new Error(provider + " status " + status + ": " + String(text).slice(0, 200));
      if (provider === "kilo" && attempt === 0 && (status === 429 || status >= 500)) {
        await new Promise((r) => setTimeout(r, 1200));
        continue;
      }
      break;
    } catch (err) {
      lastError = err;
      break;
    }
    }
  }

  console.error("chat upstream gagal:", lastError && lastError.message);
  res.status(502).json({
    error: "Server AI gratis sedang sibuk/kena batas sesaat. Coba lagi sebentar lagi.",
    fallback: fallbackReply(lastUser && lastUser.content),
  });
}
