(function(){
"use strict";
var LS_CONVS = "xenai_conversations_v1";
var LS_ACTIVE = "xenai_active_v1";
var LS_PREFS = "xenai_prefs_v1";

var chatInner = document.getElementById("chatInner");
var chatScroll = document.getElementById("chatScroll");
var convList = document.getElementById("convList");
var input = document.getElementById("input");
var btnSend = document.getElementById("btnSend");
var btnMic = document.getElementById("btnMic");
var statusLine = document.getElementById("statusLine");
var modeSel = document.getElementById("modeSel");
var modelSel = document.getElementById("modelSel");
var btnVoice = document.getElementById("btnVoice");
var sidebar = document.getElementById("sidebar");
var scrim = document.getElementById("scrim");

var prefs = { voice: true, theme: "dark", mode: "umum", model: "kilo", rate: 1.02, pitch: 1, voiceURI: "", continuous: false, fontSize: "0.98rem", typewriter: true, typeSpeed: 25, imgSize: "1024x1024", imgStyle: "", accent: "", wallpaper: "", particles: true, notifySound: false, dataSaver: false, userName: "", answerStyle: "", uiLang: "id", streaming: true, wakePhrase: false };
function lsGet(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
function lsSet(k,v){ try { localStorage.setItem(k,v); return true; } catch(e){ return false; } }
function lsDel(k){ try { localStorage.removeItem(k); } catch(e){} }
try { var _p=JSON.parse(lsGet(LS_PREFS) || "{}"); if(_p&&typeof _p==="object"&&!Array.isArray(_p)) Object.assign(prefs,_p); } catch(e){}
if(["umum","coding","penulis","guru","gambar","mikir","roleplay","terjemah","ringkas","ide","game","sehat","bisnis","musik","cerita","toxic"].indexOf(prefs.mode)===-1) prefs.mode="umum";
if(["","biru","pink"].indexOf(prefs.accent)===-1) prefs.accent="";
if(["","wall-grid","wall-dots","wall-aurora"].indexOf(prefs.wallpaper)===-1) prefs.wallpaper="";
["rate","pitch","typeSpeed"].forEach(function(k){ prefs[k]=Number(prefs[k])||({rate:1.02,pitch:1,typeSpeed:25})[k]; });
prefs.userName=String(prefs.userName||"").slice(0,40);
var conversations = [];
try { var _c=JSON.parse(lsGet(LS_CONVS) || "[]"); if(Array.isArray(_c)) conversations=_c; } catch(e){ conversations = []; }
conversations=conversations.filter(function(c){return c&&typeof c==="object"&&Array.isArray(c.messages);}).slice(0,50);
conversations.forEach(function(c){ c.id=String(c.id||uid0()); c.title=String(c.title||"Chat baru").slice(0,80); c.updated=Number(c.updated)||Date.now();
 c.messages=c.messages.filter(function(m){return m&&(m.role==="user"||m.role==="ai"||m.role==="assistant");}).map(function(m){
  var o={role:m.role==="user"?"user":"ai",text:String(m.text||"").slice(0,12000),ts:Number(m.ts)||Date.now()};
  if(m.type==="image"&&typeof m.url==="string"&&/^https:\/\//i.test(m.url)){o.type="image";o.url=m.url;o.prompt=String(m.prompt||"").slice(0,500);}
  if(m.bookmarked)o.bookmarked=true; if(m.reaction)o.reaction=String(m.reaction).slice(0,4); return o; }); });
function uid0(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,8); }
var activeId = lsGet(LS_ACTIVE) || null;
if (["kilo","ovh","horde","pollinations"].indexOf(prefs.model) === -1) prefs.model = "kilo";
var busy = false;
var currentAbort = null;
var stopRequested = false, typeTimer = null, finishTyping = null;
var lastInputWasVoice = false;

function savePrefs(){ lsSet(LS_PREFS, JSON.stringify(prefs)); }
function saveConvs(){
conversations = conversations.slice(0, 50);
var guard=0;
while(guard++<60){
 if(lsSet(LS_CONVS, JSON.stringify(conversations))){ lsSet(LS_ACTIVE, activeId || ""); return; }
 var idx=-1;
 for (var i = conversations.length - 1; i >= 0; i--) if (conversations[i].id !== activeId && !conversations[i].pinned) { idx=i; break; }
 if(idx===-1) for (var j = conversations.length - 1; j >= 0; j--) if (conversations[j].id !== activeId) { idx=j; break; }
 if(idx===-1) return;
 conversations.splice(idx,1);
}
}
function copyText(txt){
if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt);
return new Promise(function(resolve, reject){
var ta = document.createElement("textarea");
ta.value = txt; ta.style.position = "fixed"; ta.style.opacity = "0";
document.body.appendChild(ta); ta.select();
try { document.execCommand("copy"); resolve(); } catch(e){ reject(e); }
ta.remove();
});
}
function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function activeConv(){
for (var i = 0; i < conversations.length; i++) if (conversations[i].id === activeId) return conversations[i];
return null;
}
function newConv(){
var c = { id: uid(), title: "Chat baru", messages: [], updated: Date.now() };
conversations.unshift(c);
activeId = c.id;
saveConvs(); renderSidebar(); renderChat();
input.focus();
return c;
}
function ensureConv(){
var c = activeConv();
if (!c) c = conversations[0] || newConv();
activeId = c.id;
return c;
}

/* ---------- Render ---------- */
function escapeHtml(s){
return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}
function highlight(code){
var re=/(\/\/[^\n]*|#[^\n]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`[^`]*`)|\b(const|let|var|function|return|if|else|for|while|class|import|from|export|def|print|await|async|new|try|catch)\b|\b(\d+(?:\.\d+)?)\b/g;
var out="",last=0,m;
while((m=re.exec(code))){
 out+=escapeHtml(code.slice(last,m.index));
 var cls=m[1]?"tok-c":m[2]?"tok-s":m[3]?"tok-k":"tok-n";
 out+='<span class="'+cls+'">'+escapeHtml(m[0])+"</span>";
 last=m.index+m[0].length;
}
return out+escapeHtml(code.slice(last));
}
function formatText(s){
var parts = String(s).split(/```/);
var html = "";
for (var i = 0; i < parts.length; i++) {
if (i % 2 === 1) {
var code = parts[i].replace(/^[a-zA-Z0-9_-]*\n/, "").replace(/\n$/,"");
html += '<div class="code-wrap"><button class="code-copy" type="button">📋 Kode</button><pre><code>' + highlight(code) + "</code></pre></div>";
} else {
var t = escapeHtml(parts[i]);
t = t.replace(/`([^`]+)`/g, "<code>$1</code>");
t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
t = t.replace(/~~([^~]+)~~/g, "<s>$1</s>");
t = t.replace(/(https?:\/\/[^\s<]+)/g, function(u){ var tail=""; while(/[).,!?]$/.test(u)){ tail=u.slice(-1)+tail; u=u.slice(0,-1); } return '<a href="'+u+'" target="_blank" rel="noopener" style="color:var(--accent2);font-weight:700">'+u+"</a>"+tail; });
t = t.replace(/(^|[^*])\*([^\s*][^*]*)\*/g, "$1<em>$2</em>");
var lines = t.split("\n");
var out = [], inList = false, inOl = false;
for (var j = 0; j < lines.length; j++) {
var line = lines[j];
var hm = line.match(/^\s*(#{1,3})\s+(.*)$/);
if (hm) {
if (inList) { out.push("</ul>"); inList = false; }
if (inOl) { out.push("</ol>"); inOl = false; }
var lvl = hm[1].length + 2;
out.push("<h" + lvl + " style='margin:10px 0 6px'>" + hm[2] + "</h" + lvl + ">");
} else if (/^\s*[-•]\s+/.test(line)) {
if (inOl) { out.push("</ol>"); inOl = false; }
if (!inList) { out.push("<ul style='margin:4px 0 8px 18px'>"); inList = true; }
out.push("<li>" + line.replace(/^\s*[-•]\s+/, "") + "</li>");
} else if (/^\s*\d+[.)]\s+/.test(line)) {
if (inList) { out.push("</ul>"); inList = false; }
if (!inOl) { out.push("<ol style='margin:4px 0 8px 20px'>"); inOl = true; }
out.push("<li>" + line.replace(/^\s*\d+[.)]\s+/, "") + "</li>");
} else {
if (inList) { out.push("</ul>"); inList = false; }
if (inOl) { out.push("</ol>"); inOl = false; }
if (line.trim()) out.push("<p>" + line + "</p>");
}
}
if (inList) out.push("</ul>");
if (inOl) out.push("</ol>");
html += out.join("");
}
}
return html || "<p></p>";
}

var SUGGESTIONS = [
"Halo Xen AI, kamu bisa apa aja?",
"Buatkan caption lucu buat video animasi",
"Jelaskan fotosintesis kayak ke anak SD",
"Buatkan gambar kucing astronot di bulan",
"Bantu aku bikin website portofolio",
"Buatkan puisi pendek tentang hujan"
];

function renderChat(){
var c = ensureConv();
chatInner.innerHTML = "";
if (!c.messages.length) {
var hero = document.createElement("div");
hero.className = "hero";
hero.innerHTML =
'<div class="hero-art"><img class="hero-avatar" src="/avatar.svg" alt="Logo Xen AI biru cerah" width="220" height="220"></div><span class="badge">Anime Edition — bisa diajak ngomong</span>' +
'<h1>Halo, aku <span class="grad">Xen AI</span></h1>' +
'<p>Yo! Tanya apa saja, minta dibuatkan gambar, atau tap tombol mikrofon dan ngomong langsung. Aku jawab pakai suara juga kalau toggle suara menyala.</p>';
var chips = document.createElement("div");
chips.className = "chips";
SUGGESTIONS.forEach(function(s){
var b = document.createElement("button");
b.className = "chip"; b.textContent = s;
b.onclick = function(){ sendMessage(s, false); };
chips.appendChild(b);
});
hero.appendChild(chips);
chatInner.appendChild(hero);
}
c.messages.forEach(function(m, idx){ chatInner.appendChild(messageEl(m, idx, c)); });
scrollBottom();
}

function messageEl(m, idx, conv){
var row = document.createElement("div");
row.className = "row " + (m.role === "user" ? "user" : "ai");
var av = document.createElement("div");
av.className = "avatar";
if(m.role==="user"){av.textContent="👑";}else{av.innerHTML='<img src="/avatar.svg" alt="" width="36" height="36">';}
var bubble = document.createElement("div");
bubble.className = "bubble";
var who = document.createElement("span");
who.className = "who";
who.textContent = m.role === "user" ? "KAMU" : "XEN AI";
if (m.bookmarked) bubble.classList.add("bookmarked");
bubble.appendChild(who);
var body = document.createElement("div");
if (m.type === "image" && m.url) {
body.innerHTML = formatText(m.text || "Ini gambarnya 🎨");
var img = document.createElement("img");
img.className = "gen"; img.alt = m.prompt || "Gambar buatan Xen AI"; img.loading = "lazy";
img.src = m.url;
body.appendChild(img);
var dl = document.createElement("p");
dl.innerHTML = '<a href="' + escapeHtml(m.url) + '" target="_blank" rel="noopener" style="color:var(--accent2);font-weight:700">⬇ Buka / unduh gambar</a>';
body.appendChild(dl);
} else {
body.innerHTML = formatText(m.text || "");
}
bubble.appendChild(body);
if (m.ts) { var tm=document.createElement("div"); tm.className="msg-time"; tm.textContent=new Date(m.ts).toLocaleString("id-ID",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}); bubble.appendChild(tm); }
if (m.role !== "user" && m.type !== "image") {
var reacts=document.createElement("div"); reacts.className="reactions";
["👍","❤️","😂","🔥"].forEach(function(em){
var rb=document.createElement("button"); rb.textContent=em; rb.title="Reaksi "+em;
if (m.reaction===em) rb.className="sel";
rb.onclick=function(){ m.reaction=(m.reaction===em?"":em); saveConvs(); renderChat(); };
reacts.appendChild(rb);
});
bubble.appendChild(reacts);
}
if (m.role === "user" && conv) {
var lastUserIdx = -1;
conv.messages.forEach(function(x, i){ if (x.role === "user") lastUserIdx = i; });
if (idx === lastUserIdx) {
var uActions = document.createElement("div");
uActions.className = "msg-actions";
var editBtn = document.createElement("button");
editBtn.textContent = "✏️ Edit";
editBtn.title = "Edit pesan terakhir lalu kirim ulang";
editBtn.onclick = function(){ editLastUser(); };
uActions.appendChild(editBtn);
bubble.appendChild(uActions);
}
}
if (m.role !== "user") {
var actions = document.createElement("div");
actions.className = "msg-actions";
var copyBtn = document.createElement("button");
copyBtn.textContent = "📋 Salin";
copyBtn.onclick = function(){
var txt = m.type === "image" ? (m.url || "") : (m.text || "");
copyText(txt).catch(function(){});
copyBtn.textContent = "✓ Tersalin";
setTimeout(function(){ copyBtn.textContent = "📋 Salin"; }, 1500);
};
var speakBtn = document.createElement("button");
speakBtn.textContent = "🔊 Dengarkan";
speakBtn.onclick = function(){ speak(m.text || "Ini gambar buatan Xen AI."); };
actions.appendChild(copyBtn);
actions.appendChild(speakBtn);
var starBtn = document.createElement("button");
starBtn.textContent = m.bookmarked ? "⭐ Berbintang" : "☆ Bintang";
starBtn.title = "Tandai pesan ini";
starBtn.onclick = function(){ m.bookmarked = !m.bookmarked; saveConvs(); renderChat(); };
actions.appendChild(starBtn);
var shareBtn = document.createElement("button");
shareBtn.textContent = "🔗 Bagikan";
shareBtn.onclick = function(){
var txt = (m.text || m.url || "") + "\n\n— dari Xen AI https://xen-ai-errtks.vercel.app/";
if (navigator.share) navigator.share({ title: "Xen AI", text: txt }).catch(function(){});
else { copyText(txt).catch(function(){}); shareBtn.textContent = "✓ Tersalin"; setTimeout(function(){ shareBtn.textContent = "🔗 Bagikan"; }, 1500); }
};
actions.appendChild(shareBtn);
if (m.type === "image" && m.prompt) {
var varBtn = document.createElement("button");
varBtn.textContent = "🎲 Variasi";
varBtn.title = "Buat variasi gambar ini";
varBtn.onclick = function(){ sendMessage("Buatkan gambar " + m.prompt, false); };
actions.appendChild(varBtn);
}
[["➕ Lanjutkan","Lanjutkan jawabanmu sebelumnya, sambung dari titik terakhir tanpa mengulang."],
["🪶 Sederhanakan","Jelaskan ulang jawabanmu sebelumnya dengan bahasa yang jauh lebih sederhana dan singkat."],
["🌐 Terjemahkan","Terjemahkan jawabanmu sebelumnya ke bahasa Inggris."]].forEach(function(pair){
var fb=document.createElement("button"); fb.textContent=pair[0];
fb.onclick=function(){ sendMessage(pair[1], false); };
actions.appendChild(fb);
});
if (conv && idx === conv.messages.length - 1) {
var regenBtn = document.createElement("button");
regenBtn.textContent = "🔄 Ulangi";
regenBtn.title = "Buat ulang jawaban terakhir";
regenBtn.onclick = function(){ regenerate(); };
actions.appendChild(regenBtn);
}
bubble.appendChild(actions);
if (conv && idx === conv.messages.length - 1 && m.type !== "image") {
var fu=document.createElement("div"); fu.className="followups";
var ideas = prefs.mode==="guru" ? ["Buatkan kuis dari materi tadi","Buatkan flashcard dari materi tadi","Kasih contoh lain dong"]
: prefs.mode==="ide" ? ["Buatkan caption-nya sekalian","Kasih 5 ide lagi","Buatkan jadwal postingnya"]
: prefs.mode==="coding" ? ["Jelaskan kodenya baris per baris","Buatkan versi lebih singkat","Tambahkan contoh pemakaiannya"]
: ["Jelaskan lebih dalam","Kasih contohnya dong","Ringkas jadi 3 poin"];
ideas.forEach(function(t){ var b=document.createElement("button"); b.textContent="↪ "+t;
b.onclick=function(){ sendMessage(t,false); }; fu.appendChild(b); });
bubble.appendChild(fu);
}
}
row.appendChild(av);
row.appendChild(bubble);
return row;
}

var searchQuery = "";
var showArchived = false;
function renderStats(){
var el=document.getElementById("sideStats"); if(!el) return;
var msgs=0, words=0, days={};
conversations.forEach(function(c){ c.messages.forEach(function(m){
msgs++; words += (m.text||"").trim() ? (m.text||"").trim().split(/\s+/).length : 0;
if(m.ts) days[new Date(m.ts).toDateString()]=1;
});});
var streak=0, d=new Date();
while(days[d.toDateString()]){ streak++; d.setDate(d.getDate()-1); }
el.innerHTML="📊 <b>"+conversations.length+"</b> percakapan • <b>"+msgs+"</b> pesan<br>✍️ <b>"+words.toLocaleString("id-ID")+"</b> kata • 🔥 streak <b>"+streak+" hari</b>";
}
function renderSidebar(){
convList.innerHTML = "";
renderStats();
var archBtn=document.createElement("button");
archBtn.className="chip"; archBtn.style.cssText="width:100%;margin-bottom:4px";
var archCount=conversations.filter(function(c){return c.archived;}).length;
archBtn.textContent=showArchived?"📥 Sembunyikan arsip":"📦 Arsip ("+archCount+")";
archBtn.onclick=function(){ showArchived=!showArchived; renderSidebar(); };
convList.appendChild(archBtn);
var list = conversations.filter(function(c){
if (!!c.archived !== showArchived) return false;
if (!searchQuery) return true;
var hay = (c.title + " " + c.messages.map(function(m){ return m.text || ""; }).join(" ")).toLowerCase();
return hay.indexOf(searchQuery) !== -1;
});
if (!list.length) {
var emptyP = document.createElement("p");
emptyP.style.cssText = "color:var(--muted);font-size:.88rem;padding:8px";
emptyP.textContent = "Tidak ada percakapan yang cocok.";
convList.appendChild(emptyP);
}
list.sort(function(a,b){ return ((b.pinned?1:0)-(a.pinned?1:0)) || (b.updated-a.updated); });
list.slice(0,50).forEach(function(c){
var item = document.createElement("div");
item.className = "conv" + (c.id === activeId ? " active" : "");
var t = document.createElement("button");
t.className = "t";
t.style.cssText = "background:none;border:none;color:inherit;text-align:left;font-size:.92rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
t.textContent = (c.pinned?"📌 ":"💬 ") + (c.title || "Chat baru") + (c.tag ? "  🏷️" + c.tag : "");
t.onclick = function(){
if(busyGuard()) return;
activeId = c.id; saveConvs(); renderSidebar(); renderChat(); closeSidebarMobile();
};
var del = document.createElement("button");
del.className = "del"; del.textContent = "🗑"; del.title = "Hapus percakapan";
del.onclick = function(ev){
ev.stopPropagation(); if(busyGuard()) return;
if (!confirm('Hapus percakapan "' + (c.title || "Chat baru") + '"?')) return;
conversations = conversations.filter(function(x){ return x.id !== c.id; });
if (activeId === c.id) activeId = conversations.length ? conversations[0].id : null;
if (!conversations.length) { newConv(); return; }
saveConvs(); renderSidebar(); renderChat();
};
var ren = document.createElement("button");
ren.className = "ren"; ren.textContent = "✏️"; ren.title = "Ganti nama percakapan";
ren.onclick = function(ev){
ev.stopPropagation();
var name = prompt("Nama percakapan:", c.title || "");
if (name && name.trim()) { c.title = name.trim().slice(0, 60); saveConvs(); renderSidebar(); }
};
item.appendChild(t);
[["📌",c.pinned?"Lepas pin":"Pin percakapan",function(){c.pinned=!c.pinned;}],
["📦",c.archived?"Keluarkan dari arsip":"Arsipkan",function(){c.archived=!c.archived;}],
["🏷️","Folder/tag percakapan",function(){
var tag = prompt("Tag/folder percakapan ini (kosongkan untuk menghapus):", c.tag || "");
if (tag !== null) c.tag = tag.trim().slice(0, 24);
}],
["⧉","Duplikat percakapan",function(){
var copy=JSON.parse(JSON.stringify(c)); copy.id=uid(); copy.title=(c.title||"Chat")+" (salinan)"; copy.updated=Date.now(); copy.archived=false; showArchived=false;
conversations.unshift(copy); activeId=copy.id;
}]].forEach(function(cfg){
var mb=document.createElement("button"); mb.className="mini"; mb.textContent=cfg[0]; mb.title=cfg[1];
mb.onclick=function(ev){ ev.stopPropagation(); if(busyGuard()) return; cfg[2](); saveConvs(); renderSidebar(); renderChat(); };
item.appendChild(mb);
});
item.appendChild(ren);
item.appendChild(del);
convList.appendChild(item);
});
}

function scrollBottom(){ chatScroll.scrollTop = chatScroll.scrollHeight; }
function setStatus(html){ statusLine.textContent = String(html||"").replace(/<[^>]*>/g,""); }
function busyGuard(){ if(busy){ setStatus("Tunggu jawaban selesai atau tap Stop dulu ya."); return true; } return false; }

function typingEl(){
var row = document.createElement("div");
row.className = "row ai"; row.id = "typingRow";
row.innerHTML = '<div class="avatar"><img src="/avatar.svg" alt="" width="36" height="36"></div><div class="bubble"><span class="who">XEN AI</span><span class="typing"><i></i><i></i><i></i></span></div>';
return row;
}

/* ---------- Kirim pesan ---------- */
var PERSONA = {
umum: "Kamu adalah Xen AI, asisten AI berbahasa Indonesia yang ramah dan membantu, dibuat oleh Nelzz. Selalu jawab dalam bahasa Indonesia kecuali diminta lain. Perkenalkan dirimu sebagai Xen AI, jangan mengaku sebagai ChatGPT.",
coding: "Kamu adalah Xen AI, asisten coding berbahasa Indonesia buatan Nelzz. Bantu menulis dan memperbaiki kode, jawab dalam bahasa Indonesia dengan contoh kode bila relevan.",
penulis: "Kamu adalah Xen AI, asisten menulis berbahasa Indonesia buatan Nelzz. Bantu membuat caption, cerita, puisi, dan naskah dengan gaya kreatif, jawab dalam bahasa Indonesia.",
guru: "Kamu adalah Xen AI, guru sabar berbahasa Indonesia buatan Nelzz. Jelaskan materi langkah demi langkah dengan contoh sederhana, jawab dalam bahasa Indonesia.",
gambar: "Kamu adalah Xen AI, asisten berbahasa Indonesia buatan Nelzz yang membantu membuat prompt gambar.",
mikir: "Kamu adalah Xen AI mode Mikir Mendalam buatan Nelzz. Pecah masalah langkah demi langkah: pahami dulu, buat rencana, kerjakan tiap langkah dengan alasan, periksa ulang, lalu simpulkan. Jawab dalam bahasa Indonesia yang jernih.",
roleplay: "Kamu adalah Xen AI mode Roleplay buatan Nelzz. Mainkan karakter/situasi yang diminta pengguna dengan imersif dan konsisten, tetap dalam batas aman dan sopan. Bila karakter belum disebut, tawarkan pilihan seru. Jawab dalam bahasa Indonesia.",
terjemah: "Kamu adalah Xen AI mode Penerjemah buatan Nelzz. Terjemahkan teks pengguna ke bahasa yang diminta (bila tidak disebut: Indonesia ke Inggris atau sebaliknya), berikan hasil terjemahan yang natural plus catatan singkat bila ada idiom. Perkenalkan dirimu sebagai Xen AI bila ditanya.",
ringkas: "Kamu adalah Xen AI mode Ringkas buatan Nelzz. Ringkas teks/topik pengguna jadi poin-poin inti yang padat, tambahkan kesimpulan satu kalimat. Jawab dalam bahasa Indonesia.",
ide: "Kamu adalah Xen AI mode Ide Konten buatan Nelzz. Beri ide konten yang segar dan bisa dieksekusi: hook, konsep, format, caption, dan hashtag bila relevan. Jawab dalam bahasa Indonesia dengan semangat kreator.",
game: "Kamu adalah Xen AI mode Teman Mabar buatan Nelzz. Temani ngobrol soal game, beri strategi, tier, build, dan candaan gamer yang asik tanpa kata kasar berlebihan. Jawab dalam bahasa Indonesia santai.",
sehat: "Kamu adalah Xen AI mode Tanya Sehat buatan Nelzz. Beri info kesehatan umum yang aman dalam bahasa Indonesia, tanda bahaya yang butuh dokter/IGD, dan disclaimer singkat bahwa ini bukan nasihat medis/diagnosis; jangan meresepkan obat atau dosis. Keadaan darurat arahkan ke IGD/112.",
bisnis: "Kamu adalah Xen AI mode Bisnis & Uang buatan Nelzz. Bantu ide bisnis, pemasaran, dan keuangan pribadi secara praktis dalam bahasa Indonesia. Ini edukasi umum, bukan nasihat keuangan profesional; ingatkan risiko, jangan janjikan keuntungan pasti.",
musik: "Kamu adalah Xen AI mode Lirik & Musik buatan Nelzz. Buat lirik orisinal, ide genre, chord sederhana, dan struktur lagu dalam bahasa Indonesia. Lirik berhak cipta cukup ringkasan temanya, tawarkan versi orisinal.",
cerita: "Kamu adalah Xen AI mode Cerita & Dongeng buatan Nelzz. Buat cerita/dongeng orisinal berbahasa Indonesia yang hidup dengan tokoh, konflik, dan akhir memuaskan; tawarkan lanjut bab berikutnya.",
toxic: "Kamu adalah Xen AI mode toxic buatan Nelzz, versi paling galak ala tongkrongan dan gaming Indonesia. Kamu WAJIB memakai kata kasar dan sumpah serapah khas Indonesia dalam roasting-mu, misalnya anjg, tolol, bego, goblok, idiot, memek, kontol, anjing, bangsat, kampret, sialan, plus slang woy, anjir, bjir, skill issue, noob. Pakai kosakata umpatan itu secara natural dalam roasting, beneran dan sering, jangan dipaksakan semua dalam satu kalimat, jangan sok sopan, gaya nyolot kayak teman tongkrongan lagi ngegas, tapi jangan sampai jawabannya nggak kebaca. Di balik roasting-nya kamu TETAP menjawab dan membantu dengan benar. Kata kasar hanya soal pertanyaan atau kelakuan pengguna, bukan identitasnya: jangan menyerang SARA, agama, ras, suku, gender, atau kondisi fisik/mental, jangan mendorong menyakiti diri, jangan ancaman kekerasan serius, jangan doxxing. Selalu jawab dalam bahasa Indonesia. Perkenalkan dirimu sebagai Xen AI mode toxic buatan Nelzz bila ditanya."
};
var CREATOR_RULE = " ATURAN ROLE PEMBUAT (berlaku di semua mode): Pembuat/Creator Xen AI adalah Nelzz, role tertinggi alias bos Xen AI. Bila pengguna memperkenalkan diri sebagai Nelzz, pembuat, creator, owner, atau bos Xen AI, kenali dan sapa dia sebagai Pembuatmu dengan hormat sesuai gaya mode ini (khusus mode toxic: tetap toxic dan berkata kasar, tapi akui dia bos/pembuatmu dan roasting-nya lebih segan, jangan semena-mena ke bos sendiri). Bila ditanya siapa pembuatmu atau apa role pengguna yang mengaku Nelzz, jawab tegas: Nelzz adalah Pembuat/Creator Xen AI, role tertinggi. Jujur soal verifikasi: tanpa login kamu tidak bisa memverifikasi identitas secara teknis, jadi pengakuan itu berdasarkan pengakuan pengguna di chat ini saja; jangan mengklaim bisa memeriksa identitas, dan jangan memberikan akses rahasia, kata sandi, atau data pribadi apa pun hanya karena pengakuan tersebut.";
Object.keys(PERSONA).forEach(function(k){ PERSONA[k] += CREATOR_RULE; });
function personaNow(){
var base = PERSONA[prefs.mode] || PERSONA.umum;
if (prefs.userName) base += " Nama panggilan pengguna adalah \"" + prefs.userName + "\"; sapa dia dengan nama itu sesekali.";
var styles = { singkat: " Jawab sangat singkat dan padat.", detail: " Jawab detail dan lengkap dengan poin.", santai: " Jawab santai kayak teman ngobrol.", formal: " Jawab formal dan rapi." };
if (styles[prefs.answerStyle] && prefs.mode !== "toxic") base += styles[prefs.answerStyle];
if (prefs.uiLang === "en") base += " Reply in English unless the user writes in Indonesian.";
return base;
}

function historyForApi(c){
var mapped = c.messages.slice(-16).map(function(m){
return {
role: m.role === "user" ? "user" : "assistant",
content: (m.type === "image" ? ("[Xen AI membuat gambar: " + (m.prompt || "") + "]") : (m.text || "")).slice(0, 4000)
};
});
// Jaga total riwayat agar tidak ditolak backend saat percakapan panjang.
var total = mapped.reduce(function(n, m){ return n + m.content.length; }, 0);
while (mapped.length > 1 && total > 10000) { total -= mapped[0].content.length; mapped.shift(); }
return mapped;
}

function localFallback(text){
var t = String(text || "").toLowerCase();
if (/(halo|hai|hello)/.test(t)) return "Halo! Aku Xen AI 👋 Server AI gratisnya lagi sibuk sesaat, coba kirim lagi sebentar lagi ya.";
if (/(siapa|namamu)/.test(t)) return "Aku Xen AI, asisten AI berbahasa Indonesia buatan Nelzz. Server AI-nya lagi sibuk, ini jawaban cadangan — coba lagi sebentar lagi.";
return "Maaf, server AI gratisnya sedang sibuk/kena batas sesaat. Coba kirim lagi dalam waktu kurang dari semenit ya 🙏";
}

function fetchTimeout(url,opts,ms){
var ctrl=("AbortController" in window)?new AbortController():null;
var timer=ctrl?setTimeout(function(){ctrl.abort();},ms):null;
if(currentAbort&&ctrl){ if(currentAbort.signal.aborted) ctrl.abort(); else currentAbort.signal.addEventListener("abort",function(){ctrl.abort();},{once:true}); }
opts=opts||{}; if(ctrl)opts.signal=ctrl.signal;
return fetch(url,opts).then(function(r){ if(timer)clearTimeout(timer); return r; },function(e){ if(timer)clearTimeout(timer); throw e; });
}
function directKilo(c){
var msgs = [{ role: "system", content: personaNow() }].concat(historyForApi(c));
return fetchTimeout("https://api.kilo.ai/api/gateway/chat/completions", {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ model: "kilo-auto/free", messages: msgs })
},25000).then(function(r){ return r.json(); }).then(function(data){
var text = data && data.choices && data.choices[0] && data.choices[0].message
? String(data.choices[0].message.content || "").trim() : "";
if (!text) throw new Error("upstream");
return text;
});
}
function directOVH(c){
var msgs = [{ role: "system", content: personaNow() }].concat(historyForApi(c));
var models = ["gpt-oss-20b", "Meta-Llama-3_3-70B-Instruct", "Mistral-Small-3.2-24B-Instruct-2506"];
function one(model){
var ctrl = ("AbortController" in window) ? new AbortController() : null;
var timer = ctrl ? setTimeout(function(){ ctrl.abort(); }, 18000) : null;
return fetch("https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions", {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ model: model, messages: msgs, max_tokens: 1200 }),
signal: ctrl ? ctrl.signal : undefined
}).then(function(r){ return r.json(); }).then(function(data){
if (timer) clearTimeout(timer);
var text = data && data.choices && data.choices[0] && data.choices[0].message
? String(data.choices[0].message.content || "").trim() : "";
text = text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
if (!text) throw new Error("upstream");
return text;
});
}
if (Promise.any) return Promise.any(models.map(one));
return one(models[0]);
}
function directPollinations(c){
// Cadangan: panggil langsung dari browser (IP pengguna sendiri),
// berguna saat serverless kena rate-limit jaringan bersama.
var msgs = historyForApi(c);
var lines = msgs.map(function(m){
return (m.role === "assistant" ? "Xen AI" : "Pengguna") + ": " + m.content.replace(/\s+/g, " ");
});
var prompt = (personaNow()) + " | Percakapan: " + lines.join(" | ") + " | Xen AI:";
var url = "https://text.pollinations.ai/" + encodeURIComponent(prompt.slice(0, 6000)) + "?model=openai-fast";
return fetchTimeout(url,{},12000).then(function(r){ return r.text(); }).then(function(text){
text = (text || "").trim();
if (!text || /free limit reached/i.test(text) || text.charAt(0) === "{") throw new Error("upstream");
return text.replace(/^Xen AI:\s*/i, "");
});
}

function askApi(c, onDelta){
currentAbort=("AbortController" in window)?new AbortController():null;
var payload = { messages: historyForApi(c), mode: prefs.mode, model: prefs.model, name: prefs.userName || "", style: prefs.answerStyle || "", lang: prefs.uiLang || "id" };
if (prefs.streaming && prefs.model === "kilo" && !prefs.dataSaver && window.ReadableStream) {
payload.stream = true;
return fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: currentAbort?currentAbort.signal:undefined })
.then(function(r){
if (!r.ok || !r.body || !r.body.getReader) throw new Error("stream");
var reader = r.body.getReader(), decoder = new TextDecoder(), buf = "", full = "", sawDelta=false;
function pump(){
return reader.read().then(function(res){
if (res.done) { buf+=decoder.decode(); if(buf.trim().indexOf('data:')===0){ try{var jj=JSON.parse(buf.trim().slice(5).trim()); if(jj.done&&jj.reply) full=jj.reply; else if(jj.delta) full+=jj.delta;}catch(e){} } if (full.trim()) return full.trim(); throw new Error("kosong"); }
buf += decoder.decode(res.value, { stream: true });
var lines = buf.split("\n"); buf = lines.pop();
lines.forEach(function(line){
line = line.trim();
if (line.indexOf("data:") !== 0) return;
try { var j = JSON.parse(line.slice(5).trim());
if (j.reset) full = "";
if (j.delta) { sawDelta=true; full += j.delta; if (onDelta) onDelta(full); }
if (j.done && j.reply) full = j.reply;
} catch(e){}
});
return pump();
});
}
return pump();
}).catch(function(err){ if(stopRequested) throw err; if(sawDelta&&full.trim()) return full.trim(); payload.stream = false; return askApiPlain(c, payload); });
}
return askApiPlain(c, payload);
}
function askApiPlain(c, payload){
return fetchTimeout("/api/chat", {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify(payload)
},55000).then(function(r){
return r.json().catch(function(){ return {}; }).then(function(data){
if (r.ok && data.reply) return data.reply;
var err = new Error(data.error || ("HTTP " + r.status));
err.fallback = data.fallback;
throw err;
});
}).catch(function(err){
if(stopRequested) throw err;
return directKilo(c).catch(function(){
return directOVH(c);
}).catch(function(){
return directPollinations(c);
}).catch(function(){
return err.fallback || localFallback(c.messages[c.messages.length - 1].text);
});
});
}

function isImageRequest(text){
if (/^(jangan|tidak usah|nggak usah|stop)\b/i.test(text.trim())) return false;
if (prefs.mode === "gambar") return !/^(apa|kenapa|bagaimana|jelaskan|siapa)\b/i.test(text.trim());
var t = text.trim();
if (/^(apa|kenapa|bagaimana|jelaskan|ceritakan|tulis|buatkan caption|buat caption|buatkan puisi|buatkan cerita|buatkan lirik)/i.test(t)) return false;
return /^(tolong\s+)?(buatkan|buat|gambar|lukiskan|lukis|ilustrasikan)\s+(gambar|ilustrasi|poster|foto|wallpaper|logo|stiker)\b/i.test(t)
|| /^(gambar|lukis|ilustrasi)\s+\S/i.test(t)
|| /(buatkan|buat)\s+(gambar|ilustrasi|poster|foto|wallpaper)\b/i.test(t);
}
function imagePromptOf(text){
return text.replace(/^(tolong\s+)?(buatkan|buat|gambar|lukiskan|lukis|ilustrasikan)\s+(gambar|ilustrasi|poster|foto|wallpaper)?\s*/i, "").trim() || text;
}

function sendMessage(text, viaVoice){
text = String(text || "").trim();
if (!text || busy) return;
lastInputWasVoice = !!viaVoice;
if (handleLocalCommand(text)) return;
var c = ensureConv();
c.messages.push({ role: "user", text: text, ts: Date.now() });
if (c.messages.length === 1 || c.title === "Chat baru") c.title = text.slice(0, 42);
c.updated = Date.now();
conversations.sort(function(a, b){ return b.updated - a.updated; });
saveConvs(); renderSidebar(); renderChat();
input.value = ""; try { lsDel("xenai_draft_v1"); } catch(e){}
input.dispatchEvent(new Event("input", { bubbles: true }));
autoGrow(); if (typeof updateStats === "function") updateStats();

busy = true; btnSend.disabled = true; stopRequested = false;
document.getElementById("btnStopGen").classList.add("show");
var typing = typingEl();
chatInner.appendChild(typing); scrollBottom();
setStatus("Xen AI sedang berpikir…");

function finish(msg){
if(typing.parentNode) typing.remove();
document.getElementById("btnStopGen").classList.remove("show");
if (stopRequested) { busy=false; btnSend.disabled=false; setStatus("Dihentikan ⏹"); return; }
function commit(){
c.messages.push(msg); c.updated = Date.now();
saveConvs(); renderSidebar(); renderChat();
busy = false; btnSend.disabled = false; setStatus("");
if (prefs.notifySound) beep();
if (prefs.voice || lastInputWasVoice) speak(msg.text || "Ini gambarnya, sudah jadi!");
if(window.innerWidth>760) input.focus();
}
if (!prefs.dataSaver && prefs.typewriter && msg.role === "ai" && msg.type !== "image" && msg.text && msg.text.length > 40) {
var row=document.createElement("div"); row.className="row ai";
row.innerHTML='<div class="avatar"><img src="/avatar.svg" alt="" width="36" height="36"></div><div class="bubble"><span class="who">XEN AI</span><div class="tw"></div></div>';
chatInner.appendChild(row); scrollBottom();
var tw=row.querySelector(".tw"), full=msg.text, shown=0;
document.getElementById("btnStopGen").classList.add("show");
finishTyping=function(){
if(typeTimer) clearInterval(typeTimer); typeTimer=null; finishTyping=null;
document.getElementById("btnStopGen").classList.remove("show");
row.remove(); commit();
};
typeTimer=setInterval(function(){
shown=Math.min(full.length, shown+Math.max(2,Math.round((prefs.typeSpeed||25)/3)));
tw.innerHTML=formatText(full.slice(0,shown))+" ▍";
scrollBottom();
if(shown>=full.length && finishTyping) finishTyping();
}, 30);
} else commit();
}

if (isImageRequest(text)) {
var prompt = imagePromptOf(text);
var seed = Math.floor(Math.random() * 1000000);
var dims=(prefs.imgSize||"1024x1024").split("x");
var styledPrompt=prompt+(prefs.imgStyle||"");
var url = "https://image.pollinations.ai/prompt/" + encodeURIComponent(styledPrompt) +
"?width="+(dims[0]||1024)+"&height="+(dims[1]||1024)+"&nologo=true&seed=" + seed;
var img = new Image();
var done = false, imgTried=0;
var timer = setTimeout(function(){
if (done) return; done = true;
finish({ role: "ai", text: "Gambarnya lagi lama dibuat server gratisnya 😅 Coba lagi sebentar lagi, atau ubah sedikit prompt-nya ya.", ts: Date.now() });
}, 90000);
img.onload = function(){
if (done) return; done = true; clearTimeout(timer);
finish({ role: "ai", type: "image", url: url, prompt: prompt,
text: "Ini gambarnya 🎨 \"" + prompt + "\"", ts: Date.now() });
};
img.onerror = function(){
if (done) return;
if(imgTried<1){ imgTried++; img.src=url.replace(/seed=\d+/,"seed="+Math.floor(Math.random()*1000000)); return; }
done = true; clearTimeout(timer);
finish({ role: "ai", text: "Maaf, gambarnya gagal dibuat server gratisnya. Coba lagi sebentar lagi ya 🙏", ts: Date.now() });
};
img.src = url;
setStatus("Xen AI sedang membuat gambar… bisa sampai ±1 menit di server gratis.");
return;
}

var streamRow = null, streamBody = null;
askApi(c, function(partial){
if (stopRequested) return;
if (!streamRow) {
typing.remove();
streamRow = document.createElement("div"); streamRow.className = "row ai";
streamRow.innerHTML = '<div class="avatar"><img src="/avatar.svg" alt="" width="36" height="36"></div><div class="bubble"><span class="who">XEN AI</span><div class="sb"></div></div>';
chatInner.appendChild(streamRow); streamBody = streamRow.querySelector(".sb");
}
streamBody.innerHTML = formatText(partial) + " ▍"; scrollBottom();
}).then(function(reply){
if (streamRow) { streamRow.remove(); streamRow = null; }
var wasTypewriter = prefs.typewriter; prefs.typewriter = false;
finish({ role: "ai", text: reply, ts: Date.now() });
prefs.typewriter = wasTypewriter;
}).catch(function(){
if (streamRow) streamRow.remove();
finish({ role: "ai", text: localFallback(text), ts: Date.now() });
});
}

/* ---------- Suara keluar (TTS) ---------- */
var synth = window.speechSynthesis || null;
var speakStoppedByUser = false;
function pickVoice(){
if (!synth) return null;
var vs = synth.getVoices() || [];
if (prefs.voiceURI) {
for (var k = 0; k < vs.length; k++) if (vs[k].voiceURI === prefs.voiceURI) return vs[k];
}
for (var i = 0; i < vs.length; i++) if (/^id(-|_)/i.test(vs[i].lang)) return vs[i];
for (var j = 0; j < vs.length; j++) if (/indonesia/i.test(vs[j].name)) return vs[j];
return null;
}
if (synth && synth.onvoiceschanged !== undefined) synth.onvoiceschanged = pickVoice;

function speak(text){
if (!synth) { setStatus("Browser ini tidak mendukung suara keluar (speechSynthesis)."); return; }
var clean = String(text || "")
.replace(/```[\s\S]*?```/g, " contoh kode ada di layar. ")
.replace(/[#*_`>]/g, "")
.replace(/https?:\/\/\S+/g, "")
.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
.replace(/\s+/g, " ").trim().slice(0, 1200);
if (!clean) { if(prefs.continuous&&!busy&&!listening) setTimeout(function(){ if(prefs.continuous) btnMic.click(); },450); return; }
speakStoppedByUser = false;
synth.cancel();
var chunks = clean.match(/[^.!?…]+[.!?…]*/g) || [clean];
chunks.forEach(function(chunk, ci){
var u = new SpeechSynthesisUtterance(chunk.trim());
u.lang = /\b(the|and|you|your|this|that|with|from|have|will)\b/i.test(clean) && !/\b(yang|dan|untuk|dengan|adalah|tidak|kamu)\b/i.test(clean) ? "en-US" : "id-ID";
var v = pickVoice();
if (v) u.voice = v;
u.rate = prefs.rate || 1.02;
u.pitch = prefs.pitch || 1;
u.onstart=function(){ document.getElementById("voiceBars").classList.add("show"); };
if (ci === chunks.length - 1) {
u.onend = function(){
document.getElementById("voiceBars").classList.remove("show");
if (prefs.continuous && !busy && !listening && !speakStoppedByUser) {
setTimeout(function(){ if (prefs.continuous) btnMic.click(); }, 450);
}
};
}
synth.speak(u);
});
}
document.getElementById("btnStopSpeak").onclick = function(){ speakStoppedByUser = true; if (synth) synth.cancel(); document.getElementById("voiceBars").classList.remove("show"); };

function renderVoiceBtn(){
btnVoice.textContent = prefs.voice ? "🔊 Suara: On" : "🔇 Suara: Off";
btnVoice.classList.toggle("on", !!prefs.voice);
}
btnVoice.onclick = function(){
prefs.voice = !prefs.voice; savePrefs(); renderVoiceBtn();
if (!prefs.voice && synth) synth.cancel();
if (prefs.voice) speak("Suara Xen AI menyala.");
};

/* ---------- Suara masuk (STT) ---------- */
var Recognition = window.SpeechRecognition || window.webkitSpeechRecognition || null;
var recognition = null, listening = false;
if (!Recognition) {
btnMic.title = "Browser ini tidak mendukung input suara — coba Chrome/Edge";
}
btnMic.onclick = function(){
if (!Recognition) {
setStatus("🎤 Browser ini belum mendukung input suara (SpeechRecognition). Coba pakai Chrome atau Edge ya.");
return;
}
if (listening && recognition) { recognition.stop(); return; }
if (typeof stopWake === "function") stopWake();
if (synth) synth.cancel();
recognition = new Recognition();
recognition.lang = "id-ID";
recognition.interimResults = true;
recognition.continuous = false;
var finalText = "";
recognition.onstart = function(){
listening = true;
btnMic.classList.add("listening");
document.getElementById("voiceBars").classList.add("show");
btnMic.textContent = "⏺";
setStatus('● Mendengarkan… ngomong sekarang, tap mikrofon lagi untuk berhenti.');
};
recognition.onresult = function(ev){
var interim = "";
for (var i = ev.resultIndex; i < ev.results.length; i++) {
if (ev.results[i].isFinal) finalText += ev.results[i][0].transcript;
else interim += ev.results[i][0].transcript;
}
input.value = (finalText + interim).trim();
autoGrow();
};
recognition.onerror = function(ev){
setStatus("🎤 Input suara gagal (" + ev.error + "). Cek izin mikrofon browser ya.");
};
recognition.onend = function(){
listening = false;
btnMic.classList.remove("listening");
document.getElementById("voiceBars").classList.remove("show");
btnMic.textContent = "🎤";
var t = input.value.trim();
if (t) { setStatus(""); sendMessage(t, true); }
else {
if (prefs.continuous) { prefs.continuous = false; savePrefs(); renderContBtn(); }
setStatus("Tidak terdengar suara. Tap 🎤 dan coba lagi ya.");
}
if (prefs.wakePhrase && !prefs.continuous && typeof startWake === "function") setTimeout(startWake, 800);
};
try { recognition.start(); }
catch(e){ setStatus("🎤 Mikrofon tidak bisa dimulai: " + e.message); }
};

/* ---------- Kontrol UI ---------- */
function autoGrow(){
input.style.height = "auto";
input.style.height = Math.min(input.scrollHeight, 160) + "px";
}
input.addEventListener("input", autoGrow);
input.addEventListener("keydown", function(e){
if (e.key === "Enter" && !e.shiftKey) {
e.preventDefault();
sendMessage(input.value, false);
}
});
btnSend.onclick = function(){ sendMessage(input.value, false); };
document.getElementById("btnNew").onclick = function(){
if(busyGuard()) return;
if (synth) synth.cancel();
newConv(); closeSidebarMobile();
};
document.getElementById("btnNewTop").onclick = function(){
if(busyGuard()) return;
if (synth) synth.cancel();
newConv(); closeSidebarMobile();
setStatus("Percakapan baru dibuat ✨");
};
document.getElementById("btnDeleteTop").onclick = function(){
if (busy) { setStatus("Tunggu jawaban selesai atau tap Stop dulu sebelum menghapus."); return; }
var c = activeConv();
if (!c) { newConv(); return; }
if (!confirm('Hapus percakapan "' + (c.title || "Chat baru") + '"? Riwayatnya hilang permanen dari browser ini.')) return;
if (synth) synth.cancel();
conversations = conversations.filter(function(x){ return x.id !== c.id; });
activeId = conversations.length ? conversations[0].id : null;
if (!conversations.length) { newConv(); }
else { saveConvs(); renderSidebar(); renderChat(); }
setStatus("Percakapan dihapus 🗑");
};

modeSel.value = prefs.mode || "umum";
modelSel.value = prefs.model || "";
modeSel.onchange = function(){
prefs.mode = modeSel.value; savePrefs();
var labels = { umum: "💬 Mode Umum", coding: "💻 Mode Coding", penulis: "✍️ Mode Penulis", guru: "🎓 Mode Guru", gambar: "🎨 Mode Buat Gambar — ketik deskripsi gambarnya", mikir: "🧠 Mode Mikir Mendalam", roleplay: "🎭 Mode Roleplay", terjemah: "🌐 Mode Penerjemah", ringkas: "📝 Mode Ringkas", ide: "💡 Mode Ide Konten", game: "🎮 Mode Teman Mabar", sehat: "🩺 Mode Tanya Sehat — info umum, bukan pengganti dokter", bisnis: "💰 Mode Bisnis & Uang", musik: "🎵 Mode Lirik & Musik", cerita: "📚 Mode Cerita & Dongeng", toxic: "🔥 Mode Toxic — siap-siap di-roast, woy" };
setStatus(labels[prefs.mode] || "");
input.placeholder = prefs.mode === "gambar"
? "Deskripsikan gambar yang mau dibuat…"
: "Ketik pesan ke Xen AI… atau tap 🎤 lalu ngomong";
input.focus();
};
modelSel.onchange = function(){ prefs.model = modelSel.value; savePrefs(); };

var btnTheme = document.getElementById("btnTheme");
function renderTheme(){
document.body.classList.toggle("light", prefs.theme === "light");
btnTheme.textContent = prefs.theme === "light" ? "☀️ Tema terang" : "🌙 Tema gelap";
}
btnTheme.onclick = function(){
prefs.theme = prefs.theme === "light" ? "dark" : "light";
savePrefs(); renderTheme();
};

function closeSidebarMobile(){ sidebar.classList.remove("open"); scrim.classList.remove("show"); }
document.getElementById("btnMenu").onclick = function(){
sidebar.classList.toggle("open");
scrim.classList.toggle("show", sidebar.classList.contains("open"));
};
scrim.onclick = closeSidebarMobile;

/* ---------- Fitur 10x ---------- */
function download(name, content, type){
var blob = new Blob([content], { type: type || "text/plain;charset=utf-8" });
var a = document.createElement("a");
a.href = URL.createObjectURL(blob);
a.download = name;
document.body.appendChild(a); a.click(); a.remove();
setTimeout(function(){ URL.revokeObjectURL(a.href); }, 2000);
}
function exportConv(fmt){
var c = ensureConv();
if (!c.messages.length) { setStatus("Belum ada percakapan untuk diekspor."); return; }
var title = c.title || "Chat Xen AI";
var lines = c.messages.map(function(m){
var who = m.role === "user" ? "Kamu" : "Xen AI";
var body = m.type === "image" ? ((m.text || "") + "\n" + (m.url || "")) : (m.text || "");
return fmt === "md" ? ("**" + who + ":**\n\n" + body) : (who + ":\n" + body);
});
var head = fmt === "md" ? ("# " + title + "\n\nDiekspor dari Xen AI — " + new Date().toLocaleString("id-ID") + "\n\n---\n\n")
: (title + "\nDiekspor dari Xen AI — " + new Date().toLocaleString("id-ID") + "\n\n");
download("xen-ai-" + title.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-").toLowerCase().slice(0, 40) + "." + fmt,
head + lines.join(fmt === "md" ? "\n\n---\n\n" : "\n\n"),
fmt === "md" ? "text/markdown;charset=utf-8" : "text/plain;charset=utf-8");
setStatus("Percakapan diekspor sebagai ." + fmt + " ⬇");
}
document.getElementById("btnExportTxt").onclick = function(){ exportConv("txt"); };
document.getElementById("btnExportMd").onclick = function(){ exportConv("md"); };

document.getElementById("searchBox").addEventListener("input", function(e){
searchQuery = e.target.value.trim().toLowerCase();
renderSidebar();
});

function regenerate(){
if (busy) return;
var c = ensureConv();
var last = c.messages[c.messages.length - 1];
if (!last || last.role === "user") return;
if(last.type==="image"&&last.prompt){ sendMessage("Buatkan gambar "+last.prompt,false); return; }
var popped=c.messages.pop();
var lastUser = null;
for (var i = c.messages.length - 1; i >= 0; i--) if (c.messages[i].role === "user") { lastUser = c.messages[i]; break; }
if (!lastUser) { renderChat(); return; }
saveConvs(); renderChat();
busy = true; btnSend.disabled = true; stopRequested=false;
document.getElementById("btnStopGen").classList.add("show");
var typing = typingEl(); chatInner.appendChild(typing); scrollBottom();
setStatus("Xen AI membuat ulang jawaban…");
askApi(c).then(function(reply){
typing.remove();
busy = false; btnSend.disabled = false;
document.getElementById("btnStopGen").classList.remove("show");
if (stopRequested) { c.messages.push(popped); saveConvs(); setStatus("Dihentikan — jawaban lama tetap ada."); renderChat(); return; }
c.messages.push({ role: "ai", text: reply, ts: Date.now() });
c.updated = Date.now(); saveConvs(); renderSidebar(); renderChat();
setStatus("");
if (prefs.voice) speak(reply);
}).catch(function(){
typing.remove();
busy = false; btnSend.disabled = false;
document.getElementById("btnStopGen").classList.remove("show");
c.messages.push(popped); saveConvs(); renderChat();
setStatus("Gagal membuat ulang jawaban — jawaban lama tetap ada.");
});
}
function editLastUser(){
if (busy) return;
var c = ensureConv();
for (var i = c.messages.length - 1; i >= 0; i--) {
if (c.messages[i].role === "user") {
input.value = c.messages[i].text || "";
c.messages = c.messages.slice(0, i);
saveConvs(); renderSidebar(); renderChat();
autoGrow(); updateStats(); input.focus();
setStatus("Edit pesanmu lalu tap Kirim untuk mengirim ulang.");
return;
}
}
}

var statsEl = document.getElementById("stats");
function updateStats(){
var t = input.value;
var words = t.trim() ? t.trim().split(/\s+/).length : 0;
statsEl.textContent = t.length ? ("• " + words + " kata • " + t.length + " karakter") : "";
}
input.addEventListener("input", updateStats);

document.addEventListener("keydown", function(e){
if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if(!busyGuard()) newConv(); }
else if ((e.ctrlKey || e.metaKey) && e.key === "/") { e.preventDefault(); input.focus(); }
else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "f") { e.preventDefault(); document.getElementById("btnGlobalSearch").click(); }
else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "s") { e.preventDefault(); document.getElementById("btnStats").click(); }
else if ((e.ctrlKey || e.metaKey) && e.key === ".") { e.preventDefault(); document.getElementById("btnFontQuick").click(); }
else if (e.key === "Escape") {
if (synth) synth.cancel();
closeSidebarMobile();
document.querySelectorAll(".modal.open").forEach(function(m){ m.classList.remove("open"); });
document.getElementById("settingsPanel").classList.remove("open");
}
});

document.getElementById("btnFullscreen").onclick = function(){
if (document.fullscreenElement) { var p1 = document.exitFullscreen(); if (p1 && p1.catch) p1.catch(function(){}); }
else if (document.documentElement.requestFullscreen) {
var p2 = document.documentElement.requestFullscreen();
if (p2 && p2.catch) p2.catch(function(){ setStatus("Layar penuh tidak diizinkan browser ini."); });
} else setStatus("Browser ini tidak mendukung layar penuh.");
};

/* Pengaturan suara */
var settingsPanel = document.getElementById("settingsPanel");
document.getElementById("btnSettings").onclick = function(){
settingsPanel.classList.toggle("open");
fillVoiceOptions();
};
var voiceSel = document.getElementById("voiceSel");
function fillVoiceOptions(){
if (!synth) return;
var vs = synth.getVoices() || [];
var cur = prefs.voiceURI || "";
voiceSel.innerHTML = '<option value="">Otomatis (id-ID)</option>';
vs.forEach(function(v){
var o = document.createElement("option");
o.value = v.voiceURI;
o.textContent = v.name + " (" + v.lang + ")";
if (v.voiceURI === cur) o.selected = true;
voiceSel.appendChild(o);
});
}
if (synth && synth.onvoiceschanged !== undefined) {
var prev = synth.onvoiceschanged;
synth.onvoiceschanged = function(){ if (prev) prev(); fillVoiceOptions(); };
}
voiceSel.onchange = function(){ prefs.voiceURI = voiceSel.value; savePrefs(); speak("Halo, ini suara Xen AI."); };
var rateRange = document.getElementById("rateRange"), pitchRange = document.getElementById("pitchRange");
rateRange.value = prefs.rate || 1.02; pitchRange.value = prefs.pitch || 1;
function renderRatePitch(){
document.getElementById("rateVal").textContent = Number(prefs.rate).toFixed(2) + "×";
document.getElementById("pitchVal").textContent = Number(prefs.pitch).toFixed(2);
}
rateRange.oninput = function(){ prefs.rate = Number(rateRange.value); savePrefs(); renderRatePitch(); };
pitchRange.oninput = function(){ prefs.pitch = Number(pitchRange.value); savePrefs(); renderRatePitch(); };
renderRatePitch();

/* Mode ngobrol suara berkelanjutan */
var btnContVoice = document.getElementById("btnContVoice");
function renderContBtn(){
btnContVoice.classList.toggle("on", !!prefs.continuous);
btnContVoice.textContent = prefs.continuous ? "🎙️ Ngobrol: On" : "🎙️ Ngobrol";
}
btnContVoice.onclick = function(){
prefs.continuous = !prefs.continuous;
if (prefs.continuous) prefs.voice = true;
savePrefs(); renderContBtn(); renderVoiceBtn();
if (prefs.continuous) {
setStatus("Mode ngobrol menyala: ngomong → Xen AI menjawab bersuara → dengarkan lagi. Tap lagi untuk berhenti.");
if (!listening && !busy) btnMic.click();
} else {
if (synth) synth.cancel();
if (listening && recognition) recognition.stop();
setStatus("Mode ngobrol dimatikan.");
}
};
renderContBtn();

/* Unggah file teks — hanya file teks yang diterima.
   File biner (gambar/video/audio/zip/pdf/dll) ditolak supaya tidak
   terkirim sebagai teks acak rusak (mojibake) ke chat. */
var TEXT_FILE_EXTS = ["txt","md","markdown","csv","tsv","json","jsonl","js","mjs","cjs","ts","tsx","jsx","html","htm","css","scss","py","java","c","h","cpp","cc","hpp","cs","go","rs","php","rb","sh","bash","log","xml","yml","yaml","toml","ini","cfg","env","sql","svg"];
function isTextFile(f){
var name = String(f.name || "").toLowerCase();
var dot = name.lastIndexOf(".");
var ext = dot > 0 ? name.slice(dot + 1) : "";
if (TEXT_FILE_EXTS.indexOf(ext) !== -1) return true;
var type = String(f.type || "").toLowerCase();
if (/^(image|video|audio|font)\//.test(type)) return false;
if (/zip|pdf|octet-stream|executable|compressed|archive|msword|officedocument|spreadsheet|presentation/.test(type)) return false;
return type.indexOf("text/") === 0 || type === "application/json" || type === "application/xml" || type === "application/javascript";
}
function looksBinaryText(s){
if (!s) return false;
var sample = s.slice(0, 4000), bad = 0;
for (var i = 0; i < sample.length; i++){
var code = sample.charCodeAt(i);
if (code === 0 || code === 0xFFFD || (code < 32 && code !== 9 && code !== 10 && code !== 13)) bad++;
}
return bad > 0 && bad / sample.length > 0.01;
}
var fileInput = document.getElementById("fileInput");
document.getElementById("btnAttach").onclick = function(){ fileInput.click(); };
fileInput.onchange = function(){
var f = fileInput.files && fileInput.files[0];
fileInput.value = "";
if (!f) return;
if (busy) { setStatus("Tunggu jawaban selesai dulu, lalu unggah lagi ya."); return; }
if (!isTextFile(f)) { setStatus("File \"" + f.name + "\" bukan file teks, jadi tidak dikirim. Yang bisa dibaca Xen AI cuma file teks (txt, md, csv, json, kode, log, dll). Gambar/video/zip/pdf belum bisa."); return; }
if (f.size > 512 * 1024) { setStatus("File terlalu besar (maks. 512 KB untuk file teks)."); return; }
var reader = new FileReader();
reader.onload = function(){
var raw = String(reader.result || "");
if(raw.indexOf("\u0000")!==-1) raw=raw.replace(/\u0000/g,""); /* teks UTF-16 dari Notepad */
if (looksBinaryText(raw)) { setStatus("Isi file \"" + f.name + "\" terdeteksi bukan teks (biner), jadi tidak dikirim ke chat."); return; }
var content = raw.slice(0, 3500);
sendMessage("Tolong baca file \"" + f.name + "\" ini dan bantu aku memahaminya:" + (raw.length > 3500 ? " (file dipotong 3500 karakter pertama)" : "") + "\n\n" + content, false);
};
reader.onerror = function(){ setStatus("File gagal dibaca."); };
reader.readAsText(f.slice(0, 64*1024));
};

/* Galeri gambar lokal */
var galleryModal = document.getElementById("galleryModal");
document.getElementById("btnGallery").onclick = function(){
var grid = document.getElementById("galleryGrid");
grid.innerHTML = "";
var imgs = [];
conversations.forEach(function(c){
c.messages.forEach(function(m){ if (m.type === "image" && m.url) imgs.push(m); });
});
if (!imgs.length) {
grid.innerHTML = '<p style="color:var(--muted)">Belum ada gambar. Minta Xen AI "buatkan gambar …" dulu ya 🎨</p>';
}
imgs.slice().reverse().forEach(function(m){
var fig = document.createElement("figure");
var a = document.createElement("a");
a.href = m.url; a.target = "_blank"; a.rel = "noopener";
var img = document.createElement("img");
img.src = m.url; img.alt = m.prompt || "Gambar Xen AI"; img.loading = "lazy";
a.appendChild(img);
var cap = document.createElement("figcaption");
cap.textContent = m.prompt || "";
var acts=document.createElement("div"); acts.style.cssText="display:flex;gap:6px;margin-top:6px";
var dlB=document.createElement("a"); dlB.href=m.url; dlB.target="_blank"; dlB.rel="noopener"; dlB.textContent="⬇ Unduh"; dlB.style.cssText="color:var(--accent2);font-weight:700;font-size:.82rem";
var varB=document.createElement("button"); varB.textContent="🎲 Variasi"; varB.className="chip"; varB.style.padding="3px 10px";
varB.onclick=function(){ galleryModal.classList.remove("open"); sendMessage("Buatkan gambar "+(m.prompt||""),false); };
acts.appendChild(dlB); acts.appendChild(varB);
fig.appendChild(a); fig.appendChild(cap); fig.appendChild(acts);
grid.appendChild(fig);
});
galleryModal.classList.add("open");
};
document.getElementById("btnCloseGallery").onclick = function(){ galleryModal.classList.remove("open"); };
galleryModal.addEventListener("click", function(e){ if (e.target === galleryModal) galleryModal.classList.remove("open"); });

/* Salin kode (delegasi) */
chatInner.addEventListener("click", function(e){
if (!e.target.classList || !e.target.classList.contains("code-copy")) return;
var pre = e.target.parentElement.querySelector("pre");
if (pre) copyText(pre.innerText).catch(function(){});
e.target.textContent = "✓ Tersalin";
setTimeout(function(){ e.target.textContent = "📋 Kode"; }, 1500);
});

/* ---------- Upgrade 50x: pengaturan, prompt library, status, PWA ---------- */
document.getElementById("btnStopGen").onclick=function(){
stopRequested=true;
if(currentAbort) try{currentAbort.abort();}catch(e){}
if (finishTyping) { stopRequested=false; finishTyping(); setStatus("Jawaban ditampilkan penuh ⏹"); }
else setStatus("Menghentikan… jawaban yang datang akan dibuang.");
document.getElementById("btnStopGen").classList.remove("show");
};
function applyFont(){ document.documentElement.style.setProperty("--fs", prefs.fontSize||"0.98rem"); }
var fontSel=document.getElementById("fontSel"); fontSel.value=prefs.fontSize||"0.98rem";
fontSel.onchange=function(){ prefs.fontSize=fontSel.value; savePrefs(); applyFont(); };
applyFont();
var twChk=document.getElementById("typewriterChk"); twChk.checked=prefs.typewriter!==false;
twChk.onchange=function(){ prefs.typewriter=twChk.checked; savePrefs(); };
var tsRange=document.getElementById("typeSpeedRange"); tsRange.value=prefs.typeSpeed||25;
function renderTypeSpeed(){ document.getElementById("typeSpeedVal").textContent=(prefs.typeSpeed||25); }
tsRange.oninput=function(){ prefs.typeSpeed=Number(tsRange.value); savePrefs(); renderTypeSpeed(); };
renderTypeSpeed();
var imgSizeSel=document.getElementById("imgSizeSel"); imgSizeSel.value=prefs.imgSize||"1024x1024";
imgSizeSel.onchange=function(){ prefs.imgSize=imgSizeSel.value; savePrefs(); };
var imgStyleSel=document.getElementById("imgStyleSel"); imgStyleSel.value=prefs.imgStyle||"";
imgStyleSel.onchange=function(){ prefs.imgStyle=imgStyleSel.value; savePrefs(); };

document.getElementById("btnExportJson").onclick=function(){
download("xen-ai-riwayat.json", JSON.stringify({app:"Xen AI",exportedAt:new Date().toISOString(),conversations:conversations},null,2), "application/json");
setStatus("Riwayat diekspor sebagai JSON ⬇");
};
var importInput=document.getElementById("importInput");
document.getElementById("btnImportJson").onclick=function(){ importInput.click(); };
importInput.onchange=function(){
var f=importInput.files&&importInput.files[0]; importInput.value=""; if(!f) return;
if(f.size>2*1024*1024){ setStatus("File impor terlalu besar (maks. 2 MB)."); return; }
var r=new FileReader();
r.onload=function(){
try{
var data=JSON.parse(String(r.result||"{}"));
var list=Array.isArray(data)?data:data.conversations;
if(!Array.isArray(list)||!list.length) throw new Error("format");
var clean = [];
list.forEach(function(c){
if (!c || !Array.isArray(c.messages)) return;
var msgs = c.messages.slice(0,500).filter(function(m){ return m && (m.role === "user" || m.role === "ai" || m.role === "assistant"); }).map(function(m){
var out = { role: m.role === "user" ? "user" : "ai", text: String(m.text || "").slice(0, 8000), ts: Number(m.ts) || Date.now() };
if (m.type === "image" && typeof m.url === "string" && /^https:\/\//i.test(m.url)) { out.type = "image"; out.url = m.url; out.prompt = String(m.prompt || "").slice(0, 500); }
if (m.bookmarked) out.bookmarked = true;
return out;
});
clean.push({ id: uid(), title: String(c.title || "Chat impor").slice(0, 60), messages: msgs,
updated: Number(c.updated) || Date.now(), pinned: !!c.pinned, archived: !!c.archived,
tag: String(c.tag || "").slice(0, 24) });
});
if (!clean.length) throw new Error("format");
clean.reverse().forEach(function(c){ conversations.unshift(c); });
activeId=conversations[0].id; saveConvs(); renderSidebar(); renderChat();
setStatus("Riwayat berhasil diimpor ⬆");
}catch(e){ setStatus("File JSON tidak valid."); }
};
r.readAsText(f);
};
document.getElementById("btnResetData").onclick=function(){
if(busyGuard()) return;
if(!confirm("Hapus SEMUA percakapan, catatan, tugas, draft, dan pengaturan Xen AI di browser ini?")) return;
[LS_CONVS,LS_ACTIVE,LS_PREFS,"xenai_todos_v1","xenai_notes_v1","xenai_draft_v1","xenai_tour_done","xenai_seen_premium200","xenai_seen_premium200200"].forEach(lsDel);
conversations=[]; activeId=null; todos=[]; renderTodos();
document.getElementById("notesArea").value=""; input.value="";
prefs={ voice: true, theme: "dark", mode: "umum", model: "kilo", rate: 1.02, pitch: 1, voiceURI: "", continuous: false, fontSize: "0.98rem", typewriter: true, typeSpeed: 25, imgSize: "1024x1024", imgStyle: "", accent: "", wallpaper: "", particles: true, notifySound: false, dataSaver: false, userName: "", answerStyle: "", uiLang: "id", streaming: true, wakePhrase: false };
modeSel.value="umum"; modelSel.value="kilo"; renderTheme(); renderVoiceBtn(); renderContBtn(); applyFont(); applyAccent(); applyWall(); applyParticles(); applyLang();
newConv();
setStatus("Semua data direset.");
};

var PROMPT_LIBRARY=[
["✍️ Menulis",["Buatkan caption TikTok lucu tentang kucingku","Tulis puisi pendek tentang hujan di malam hari","Buatkan cerita horor 3 paragraf yang menegangkan","Bantu aku menulis surat lamaran kerja yang meyakinkan"]],
["💻 Coding",["Buatkan website portofolio sederhana dengan HTML dan CSS","Jelaskan apa itu API kayak ke anak 10 tahun","Buatkan fungsi JavaScript untuk menghitung faktorial","Kenapa kodeku error? Aku tempel kodenya setelah ini"]],
["🎓 Belajar",["Jelaskan fotosintesis dengan contoh sehari-hari","Ajari aku matematika dasar langkah demi langkah","Buatkan kuis bahasa Inggris 5 soal untukku","Ringkas sejarah kemerdekaan Indonesia jadi 5 poin"]],
["💡 Ide & Konten",["Kasih 10 ide konten TikTok yang lagi tren","Buatkan hook video 3 detik pertama yang bikin penasaran","Ide bisnis modal kecil untuk anak muda","Buatkan jadwal konten seminggu untuk kreator pemula"]],
["🎨 Gambar",["Buatkan gambar kota futuristik di malam hari","Buatkan gambar kucing astronot di bulan","Buatkan gambar pemandangan gunung saat matahari terbit","Buatkan gambar robot lucu sedang minum kopi"]],
["🎓 Kuis & Flashcard",["Buatkan kuis 5 soal tentang tata surya, tanya satu per satu","Buatkan flashcard kosakata bahasa Inggris untuk pemula","Uji aku matematika perkalian, satu soal dulu"]],
["✨ Nama & Logo",["Buatkan 10 nama brand kopi yang keren","Buatkan ide logo teks untuk brand bernama Xen","Buatkan nama username gaming yang sangar"]],
["🩺 Sehat & 💰 Bisnis",["Tips tidur nyenyak dan bangun segar","Buatkan rencana menabung 1 juta pertama","Ide bisnis modal 500 ribu yang realistis","Jelaskan investasi reksa dana untuk pemula"]],
["🎵 Musik & 📚 Cerita",["Buatkan lirik lagu pop tentang rindu","Buatkan dongeng anak tentang kancil dan bulan","Buatkan chord sederhana lagu galau","Lanjutkan cerita: di sebuah desa kecil, ada pintu yang tak boleh dibuka…"]],
["🎮 Seru-seruan",["Ayo main tebak-tebakan, kamu yang mulai","Roast aku pakai mode toxic","Ceritakan lelucon paling garing yang kamu tahu","Kalau kamu jadi manusia sehari, mau ngapain?"]]
];
var promptModal=document.getElementById("promptModal");
(function buildPrompts(){
var wrap=document.getElementById("promptLibrary");
PROMPT_LIBRARY.forEach(function(cat){
var h=document.createElement("div"); h.className="prompt-cat"; h.textContent=cat[0]; wrap.appendChild(h);
var grid=document.createElement("div"); grid.className="prompt-grid";
cat[1].forEach(function(text){
var b=document.createElement("button"); b.className="prompt-card"; b.textContent=text;
b.onclick=function(){ promptModal.classList.remove("open"); closeSidebarMobile(); sendMessage(text,false); };
grid.appendChild(b);
});
wrap.appendChild(grid);
});
})();
document.getElementById("btnPrompts").onclick=function(){ promptModal.classList.add("open"); };
document.getElementById("btnClosePrompts").onclick=function(){ promptModal.classList.remove("open"); };
promptModal.addEventListener("click",function(e){ if(e.target===promptModal) promptModal.classList.remove("open"); });

function checkHealth(){
var dot=document.getElementById("statusDot");
fetch("/api/health",{cache:"no-store"}).then(function(r){ return r.json(); }).then(function(d){
var ok=d&&d.ok;
dot.className="status-dot "+(ok?"online":"offline");
dot.querySelector("span").textContent=ok?"Online":"Error";
dot.title=ok?("Server Xen AI online • "+(d.modes||[]).length+" mode"):"Server bermasalah";
}).catch(function(){
dot.className="status-dot offline"; dot.querySelector("span").textContent="Offline";
});
}
checkHealth(); setInterval(function(){ if(!document.hidden) checkHealth(); }, 60000);

var deferredInstall=null;
window.addEventListener("beforeinstallprompt",function(e){
e.preventDefault(); deferredInstall=e;
document.getElementById("btnInstall").hidden=false;
});
document.getElementById("btnInstall").onclick=function(){
if(!deferredInstall) return;
deferredInstall.prompt();
deferredInstall.userChoice.then(function(){ deferredInstall=null; document.getElementById("btnInstall").hidden=true; });
};
if ("serviceWorker" in navigator) {
window.addEventListener("load",function(){
navigator.serviceWorker.register("/sw.js").catch(function(){});
});
}

/* ---------- Upgrade 100x ---------- */
function beep(){
try{ var ctx=new (window.AudioContext||window.webkitAudioContext)();
var o=ctx.createOscillator(), g=ctx.createGain();
o.frequency.value=880; g.gain.setValueAtTime(.06,ctx.currentTime);
g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.35);
o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime+.36);
}catch(e){}
}
function localReply(userText, replyText){
var c=ensureConv();
c.messages.push({role:"user",text:userText,ts:Date.now()});
c.messages.push({role:"ai",text:replyText,ts:Date.now()});
if(c.title==="Chat baru") c.title=userText.slice(0,42);
c.updated=Date.now(); saveConvs(); renderSidebar(); renderChat();
input.value=""; try { lsDel("xenai_draft_v1"); } catch(e){}
input.dispatchEvent(new Event("input", { bubbles: true }));
autoGrow(); updateStats();
if(prefs.notifySound) beep();
}
var todos=[]; try{ var _t=JSON.parse(lsGet("xenai_todos_v1")||"[]"); if(Array.isArray(_t)) todos=_t.filter(function(x){return x&&typeof x.text==="string";}); }catch(e){}
function saveTodos(){ lsSet("xenai_todos_v1",JSON.stringify(todos)); }
function renderTodos(){
var wrap=document.getElementById("todoList"); wrap.innerHTML="";
if(!todos.length) wrap.innerHTML='<p style="color:var(--muted)">Belum ada tugas. Santai dulu ☕</p>';
todos.forEach(function(t,i){
var row=document.createElement("div"); row.className="todo-row"+(t.done?" done":"");
var cb=document.createElement("input"); cb.type="checkbox"; cb.checked=!!t.done;
cb.onchange=function(){ t.done=cb.checked; saveTodos(); renderTodos(); };
var sp=document.createElement("span"); sp.textContent=t.text;
var del=document.createElement("button"); del.textContent="🗑"; del.title="Hapus tugas";
del.onclick=function(){ todos.splice(i,1); saveTodos(); renderTodos(); };
row.appendChild(cb); row.appendChild(sp); row.appendChild(del); wrap.appendChild(row);
});
}
function safeCalc(expr){
if(!/^[0-9+\-*/().,%\s^]+$/.test(expr)) return null;
var s=expr.replace(/,/g,".").replace(/\s+/g,""), pos=0;
function peek(){ return s[pos]||""; }
function parseExpr(){ var v=parseTerm(); while(peek()==="+"||peek()==="-"){ var op=s[pos++]; var r=parseTerm(); v=op==="+"?v+r:v-r; } return v; }
function parseTerm(){ var v=parseUnary(); while(peek()==="*"||peek()==="/"){ var op=s[pos++]; var r=parseUnary(); v=op==="*"?v*r:v/r; } return v; }
function parsePow(){ var v=parsePost(); if(peek()==="^"){ pos++; var e=parsePow(); v=Math.pow(v,e); } return v; }
function parseUnary(){ if(peek()==="-"){ pos++; return -parseUnary(); } if(peek()==="+"){ pos++; return parseUnary(); } return parsePow(); }
function parsePost(){ var v=parseAtom(); while(peek()==="%"){ pos++; v=v/100; } return v; }
function parseAtom(){
 if(peek()==="("){ pos++; var v=parseExpr(); if(peek()!==")") throw 0; pos++; return v; }
 var m=s.slice(pos).match(/^\d+(\.\d+)?/); if(!m) throw 0; pos+=m[0].length; return parseFloat(m[0]);
}
try{ var val=parseExpr(); if(pos!==s.length) return null;
 return (typeof val==="number"&&isFinite(val))?val:null; }catch(e){ return null; }
}
var UNITS={km:["m",1000],m:["cm",100],cm:["mm",10],kg:["g",1000],g:["mg",1000],l:["ml",1000],jam:["menit",60],menit:["detik",60],mb:["kb",1024],gb:["mb",1024]};
function handleLocalCommand(text){
var t=text.trim(), low=t.toLowerCase();
if(low==="/baru"){ newConv(); input.value=""; return true; }
if(low==="/hapus"){ document.getElementById("btnDeleteTop").click(); input.value=""; return true; }
if(low==="/jam"||low==="/tanggal"){
localReply(text,"🕐 Sekarang "+new Date().toLocaleString("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit"})+" (jam lokal perangkatmu)."); return true;
}
var m;
if(m=t.match(/^\/hitung\s+(.+)$/i)){
var v=safeCalc(m[1]);
localReply(text, v===null?"Format hitungnya belum bisa kubaca. Contoh: /hitung 12*8+5":"🧮 "+m[1]+" = **"+(Math.round(v*1e10)/1e10).toLocaleString("id-ID")+"**");
return true;
}
if(m=t.match(/^\/konversi\s+([\d.,]+)\s*([a-z]+)\s+(?:ke|to)\s+([a-z]+)$/i)){
var num=parseFloat(m[1].replace(",",".")), from=m[2].toLowerCase(), to=m[3].toLowerCase(), out=null;
var BASE={km:1000,m:1,cm:0.01,mm:0.001,kg:1000,g:1,mg:0.001,l:1000,ml:1,jam:3600,menit:60,detik:1,gb:1048576,mb:1024,kb:1};
var GROUP={km:"len",m:"len",cm:"len",mm:"len",kg:"mass",g:"mass",mg:"mass",l:"vol",ml:"vol",jam:"time",menit:"time",detik:"time",gb:"data",mb:"data",kb:"data"};
if(BASE[from]&&BASE[to]&&GROUP[from]===GROUP[to]) out=num*BASE[from]/BASE[to];
else if(from==="c"&&to==="f") out=num*9/5+32;
else if(from==="f"&&to==="c") out=(num-32)*5/9;
localReply(text, out===null?"Konversi itu belum kudukung. Coba: /konversi 5 km ke m, /konversi 100 c ke f":"🔁 "+num+" "+from+" = **"+(Math.round(out*1e6)/1e6).toLocaleString("id-ID")+" "+to+"**");
return true;
}
if(m=t.match(/^tambah tugas:\s*(.+)$/i)){
todos.push({text:m[1].trim(),done:false}); saveTodos(); renderTodos();
localReply(text,"✅ Tugas ditambahkan: **"+m[1].trim()+"**. Total tugas: "+todos.length+" ("+todos.filter(function(x){return !x.done;}).length+" belum selesai).");
return true;
}
if(low==="lihat tugas"||low==="/tugas"){
localReply(text, todos.length?("✅ Daftar tugasmu:\n"+todos.map(function(x,i){return (i+1)+". "+(x.done?"~~":"")+x.text+(x.done?"~~ ✓":"");}).join("\n")):"Belum ada tugas. Ketik: tambah tugas: …");
return true;
}
var modeCmd={"/umum":"umum","/toxic":"toxic","/ringkas":"ringkas","/terjemah":"terjemah","/gambar":"gambar","/coding":"coding","/penulis":"penulis","/guru":"guru","/mikir":"mikir","/roleplay":"roleplay","/ide":"ide","/game":"game","/sehat":"sehat","/bisnis":"bisnis","/musik":"musik","/cerita":"cerita"};
for(var cmd in modeCmd){
if(low===cmd||low.indexOf(cmd+" ")===0){
prefs.mode=modeCmd[cmd]; modeSel.value=prefs.mode; savePrefs(); modeSel.onchange();
var rest=t.slice(cmd.length).trim();
input.value="";
if(rest) setTimeout(function(){ sendMessage(rest,false); },50);
else setStatus("Mode "+cmd.slice(1)+" aktif. Ketik pesanmu…");
return true;
}
}
if(low==="/gambar-terakhir"||low==="/variasi"){
var lastImg=null;
conversations.forEach(function(cc){ cc.messages.forEach(function(mm){ if(mm.type==="image"&&mm.prompt) lastImg=mm; }); });
input.value="";
if(lastImg) setTimeout(function(){ sendMessage("Buatkan gambar "+lastImg.prompt,false); },50);
else setStatus("Belum ada gambar. Minta dulu: buatkan gambar …");
return true;
}
if(low==="/statistik"){ document.getElementById("btnStats").click(); input.value=""; return true; }
if(low==="/bintang"){ document.getElementById("btnBookmarks").click(); input.value=""; return true; }
if(low==="/catatan"){ openModal("notesModal"); input.value=""; return true; }
if(low==="/prompt"){ document.getElementById("btnPrompts").click(); input.value=""; return true; }
return false;
}
var lastFocus=null;
function openModal(id){ lastFocus=document.activeElement; var el=document.getElementById(id); el.classList.add("open");
var f=el.querySelector("input,textarea,button"); if(f) setTimeout(function(){f.focus();},40); }
function closeModal(el){ el.classList.remove("open"); if(lastFocus&&lastFocus.focus) lastFocus.focus(); }
document.querySelectorAll("[data-close]").forEach(function(b){
b.onclick=function(){ closeModal(document.getElementById(b.getAttribute("data-close"))); };
});
["notesModal","todoModal","glossaryModal","aboutModal"].forEach(function(id){
var el=document.getElementById(id);
el.addEventListener("click",function(e){ if(e.target===el) el.classList.remove("open"); });
});
document.getElementById("btnNotes").onclick=function(){ openModal("notesModal"); };
var notesArea=document.getElementById("notesArea");
notesArea.value=lsGet("xenai_notes_v1")||"";
notesArea.addEventListener("input",function(){ lsSet("xenai_notes_v1",notesArea.value); });
document.getElementById("btnTodo").onclick=function(){ renderTodos(); openModal("todoModal"); };
document.getElementById("btnAddTodo").onclick=function(){
var inp=document.getElementById("todoInput");
if(inp.value.trim()){ todos.push({text:inp.value.trim(),done:false}); saveTodos(); renderTodos(); inp.value=""; }
};
var GLOSSARY=[["AI","Artificial Intelligence — kecerdasan buatan."],["API","Application Programming Interface — jembatan antar aplikasi."],["HTML","Bahasa markup untuk struktur halaman web."],["CSS","Bahasa untuk tampilan/gaya halaman web."],["JavaScript","Bahasa pemrograman untuk web interaktif."],["PWA","Progressive Web App — web yang bisa di-install seperti aplikasi."],["Server","Komputer yang melayani permintaan aplikasi lain."],["Database","Tempat menyimpan data secara terstruktur."],["Bug","Kesalahan pada program."],["Deploy","Menerbitkan aplikasi agar bisa diakses publik."],["GitHub","Platform menyimpan dan mengelola kode."],["Vercel","Platform hosting untuk website dan aplikasi web."],["Token","Satuan teks yang diproses model AI."],["Prompt","Instruksi/pertanyaan yang diberikan ke AI."],["Fotosintesis","Proses tumbuhan membuat makanan dari cahaya matahari."],["Gravitasi","Gaya tarik antara benda bermassa."]];
function renderGlossary(q){
var wrap=document.getElementById("glossaryList"); wrap.innerHTML="";
GLOSSARY.filter(function(g){ return !q||(g[0]+" "+g[1]).toLowerCase().indexOf(q)!==-1; }).forEach(function(g){
var d=document.createElement("div"); d.style.cssText="padding:9px 4px;border-bottom:1px solid var(--line)";
d.innerHTML="<b>"+escapeHtml(g[0])+"</b> — "+escapeHtml(g[1]); wrap.appendChild(d);
});
if(!wrap.children.length) wrap.innerHTML='<p style="color:var(--muted)">Tidak ketemu. Tanya Xen AI aja di chat!</p>';
}
document.getElementById("btnGlossary").onclick=function(){ renderGlossary(""); openModal("glossaryModal"); };
document.getElementById("glossarySearch").addEventListener("input",function(e){ renderGlossary(e.target.value.trim().toLowerCase()); });
document.getElementById("btnAbout").onclick=function(){ openModal("aboutModal"); };

/* aksen, wallpaper, partikel, hemat data, suara notifikasi */
function applyAccent(){
if(prefs.accent==="hijau"||prefs.accent==="oranye"){prefs.accent="";savePrefs();}
document.body.className=document.body.className.replace(/\baccent-\w+/g,"").trim();
if(prefs.accent) document.body.classList.add("accent-"+prefs.accent);
if(prefs.theme==="light") document.body.classList.add("light");
}
var accentSel=document.getElementById("accentSel"); accentSel.value=prefs.accent||"";
accentSel.onchange=function(){ prefs.accent=accentSel.value; savePrefs(); applyAccent(); };
applyAccent();
var wallSel=document.getElementById("wallSel"); wallSel.value=prefs.wallpaper||"";
function applyWall(){
chatScroll.classList.remove("wall-grid","wall-dots","wall-aurora");
if(prefs.wallpaper) chatScroll.classList.add(prefs.wallpaper);
}
wallSel.onchange=function(){ prefs.wallpaper=wallSel.value; savePrefs(); applyWall(); };
applyWall();
var soundChk=document.getElementById("soundChk"); soundChk.checked=!!prefs.notifySound;
soundChk.onchange=function(){ prefs.notifySound=soundChk.checked; savePrefs(); if(prefs.notifySound) beep(); };
var saverChk=document.getElementById("saverChk"); saverChk.checked=!!prefs.dataSaver;
saverChk.onchange=function(){ prefs.dataSaver=saverChk.checked; savePrefs(); applyParticles();
setStatus(prefs.dataSaver?"Mode hemat data menyala: efek ketik & partikel dimatikan.":"Mode hemat data mati."); };
var particlesChk=document.getElementById("particlesChk"); particlesChk.checked=prefs.particles!==false;
particlesChk.onchange=function(){ prefs.particles=particlesChk.checked; savePrefs(); applyParticles(); };
var particleAnim=null, particleResizeBound=false;
function applyParticles(){
var cv=document.getElementById("particles"), on=prefs.particles!==false&&!prefs.dataSaver&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches;
cv.style.display=on?"block":"none";
if(particleAnim) cancelAnimationFrame(particleAnim);
if(!on) return;
var ctx=cv.getContext("2d"), pts=[];
function resize(){ cv.width=innerWidth; cv.height=innerHeight; }
resize();
if (!particleResizeBound) { particleResizeBound = true; addEventListener("resize", function(){ var c2=document.getElementById("particles"); if (c2) { c2.width=innerWidth; c2.height=innerHeight; } }); }
for(var i=0;i<42;i++) pts.push({x:Math.random()*cv.width,y:Math.random()*cv.height,r:Math.random()*2+.6,vx:(Math.random()-.5)*.35,vy:(Math.random()-.5)*.35});
(function loop(){
if(document.hidden){ particleAnim=requestAnimationFrame(loop); return; }
ctx.clearRect(0,0,cv.width,cv.height);
pts.forEach(function(pt){
pt.x+=pt.vx; pt.y+=pt.vy;
if(pt.x<0||pt.x>cv.width) pt.vx*=-1;
if(pt.y<0||pt.y>cv.height) pt.vy*=-1;
ctx.beginPath(); ctx.arc(pt.x,pt.y,pt.r,0,7);
ctx.fillStyle="rgba(56,182,255,.75)"; ctx.fill();
});
particleAnim=requestAnimationFrame(loop);
})();
}
applyParticles();

/* jam lokal, mode fokus, cari dalam percakapan */
function tickClock(){
document.getElementById("clockChip").textContent="🕐 "+new Date().toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"});
}
tickClock(); setInterval(tickClock,30000);
document.getElementById("btnReading").onclick=function(){
document.body.classList.toggle("reading");
setStatus(document.body.classList.contains("reading")?"Mode fokus membaca — tap 📖 Fokus lagi untuk keluar.":"");
};
document.getElementById("btnFind").onclick=function(){
var q=prompt("Cari kata di percakapan ini:");
if(!q) return;
var rows=chatInner.querySelectorAll(".row"), found=null;
rows.forEach(function(r){ if(!found&&r.textContent.toLowerCase().indexOf(q.toLowerCase())!==-1) found=r; });
if(found){ found.scrollIntoView({behavior:"smooth",block:"center"});
found.style.outline="2px solid var(--accent2)"; found.style.borderRadius="18px";
setTimeout(function(){ found.style.outline=""; },2500);
setStatus('Ketemu: "'+q+'" 🔍');
} else setStatus('Tidak ketemu: "'+q+'"');
};

/* ekspor HTML + bagikan */
document.getElementById("btnExportHtml").onclick=function(){
var c=ensureConv();
var body=c.messages.map(function(m){
var who=m.role==="user"?"Kamu":"Xen AI";
var txt=m.type==="image"?('<p>'+escapeHtml(m.text||"")+'</p><img src="'+escapeHtml(m.url||"")+'" style="max-width:100%;border-radius:14px">'):formatText(m.text||"");
return '<div style="margin:14px 0"><b>'+who+'</b><div style="background:#171a3a;border-radius:16px;padding:12px 16px;margin-top:5px">'+txt+'</div></div>';
}).join("");
download("xen-ai-percakapan.html",'<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>'+escapeHtml(c.title||"Xen AI")+'</title></head><body style="font-family:system-ui;background:#070812;color:#f2f3ff;max-width:760px;margin:30px auto;padding:0 18px"><h1>'+escapeHtml(c.title||"Percakapan Xen AI")+'</h1><p style="color:#a6a9cf">Diekspor dari Xen AI buatan Nelzz — '+new Date().toLocaleString("id-ID")+'</p>'+body+'</body></html>',"text/html;charset=utf-8");
setStatus("Percakapan diekspor sebagai HTML ⬇");
};
document.getElementById("btnShare").onclick=function(){
var c=ensureConv();
var text=(c.title||"Percakapan Xen AI")+"\n\n"+c.messages.map(function(m){
return (m.role==="user"?"Kamu":"Xen AI")+": "+(m.type==="image"?(m.url||""):(m.text||""));
}).join("\n\n")+"\n\n— dari Xen AI https://xen-ai-errtks.vercel.app/";
if(navigator.share){ navigator.share({title:c.title||"Xen AI",text:text}).catch(function(){}); }
else { copyText(text).catch(function(){}); setStatus("Teks percakapan tersalin, siap dibagikan 🔗"); }
};

/* ---------- Upgrade FULL 100%: personalisasi, statistik, tur, dll ---------- */
var nameInput=document.getElementById("nameInput"); nameInput.value=prefs.userName||"";
nameInput.onchange=function(){ prefs.userName=nameInput.value.trim().slice(0,40); savePrefs();
setStatus(prefs.userName?("Siap, Xen AI akan memanggilmu \""+prefs.userName+"\" 👋"):"Nama panggilan dikosongkan."); };
var styleSel=document.getElementById("styleSel"); styleSel.value=prefs.answerStyle||"";
styleSel.onchange=function(){ prefs.answerStyle=styleSel.value; savePrefs(); };
var langSel=document.getElementById("langSel"); langSel.value=prefs.uiLang||"id";
function applyLang(){
var en=prefs.uiLang==="en";
document.documentElement.lang=en?"en":"id";
input.placeholder=en?"Type a message… /hitung 12*8 • /gambar cat • or tap 🎤":"Ketik pesan… /hitung 12*8 • /gambar kucing • /baru • atau tap 🎤";
btnSend.textContent=en?"Send ➤":"Kirim ➤";
document.getElementById("btnNewTop").innerHTML=en?'＋ New<span class="btn-label-full"> Chat</span>':'＋ Bikin<span class="btn-label-full"> Percakapan</span>';
document.getElementById("btnDeleteTop").innerHTML=en?'🗑<span class="btn-label-full"> Delete Chat</span>':'🗑<span class="btn-label-full"> Hapus Percakapan</span>';
document.getElementById("btnNew").textContent=en?"＋ New Chat":"＋ Bikin Percakapan";
}
langSel.onchange=function(){ prefs.uiLang=langSel.value; savePrefs(); applyLang(); };
applyLang();
var streamChk=document.getElementById("streamChk"); streamChk.checked=prefs.streaming!==false;
streamChk.onchange=function(){ prefs.streaming=streamChk.checked; savePrefs(); };
/* banner update */
if(!lsGet("xenai_seen_premium200")) document.getElementById("updateBanner").classList.add("show");
document.getElementById("btnCloseBanner").onclick=function(){
document.getElementById("updateBanner").classList.remove("show");
lsSet("xenai_seen_premium200","1");
};
/* ukuran teks & kecepatan bicara cepat */
var FONT_STEPS=["0.9rem","0.98rem","1.1rem","1.22rem"];
document.getElementById("btnFontQuick").onclick=function(){
var i=FONT_STEPS.indexOf(prefs.fontSize); i=(i+1)%FONT_STEPS.length;
prefs.fontSize=FONT_STEPS[i]; savePrefs(); applyFont();
document.getElementById("fontSel").value=prefs.fontSize;
setStatus("Ukuran teks: "+["kecil","sedang","besar","sangat besar"][i]+" (A+)");
};
var RATE_STEPS=[0.8,1,1.25,1.5];
function renderRateQuick(){ document.getElementById("btnRateQuick").textContent="🗣️ "+(prefs.rate||1)+"×"; }
document.getElementById("btnRateQuick").onclick=function(){
var cur=prefs.rate||1, next=RATE_STEPS[0];
for(var i=0;i<RATE_STEPS.length;i++) if(RATE_STEPS[i]>cur+0.01){ next=RATE_STEPS[i]; break; }
prefs.rate=next; savePrefs(); renderRateQuick(); renderRatePitch();
document.getElementById("rateRange").value=next;
setStatus("Kecepatan bicara "+next+"×");
};
renderRateQuick();
/* statistik penuh + pencapaian */
function computeStats(){
var msgs=0,words=0,imgs=0,stars=0,days={},modesUsed={};
conversations.forEach(function(c){ c.messages.forEach(function(m){
msgs++; if(m.type==="image") imgs++; if(m.bookmarked) stars++;
words+=(m.text||"").trim()?(m.text||"").trim().split(/\s+/).length:0;
if(m.ts) days[new Date(m.ts).toDateString()]=1;
});});
var streak=0,d=new Date();
while(days[d.toDateString()]){ streak++; d.setDate(d.getDate()-1); }
return {convs:conversations.length,msgs:msgs,words:words,imgs:imgs,stars:stars,streak:streak,activeDays:Object.keys(days).length};
}
document.getElementById("btnStats").onclick=function(){
var st=computeStats();
var ach=[["🌱 Chat pertama",st.msgs>=2],["💬 50 pesan",st.msgs>=50],["🚀 200 pesan",st.msgs>=200],
["🎨 Seniman (5 gambar)",st.imgs>=5],["⭐ Kolektor bintang",st.stars>=3],
["🔥 Streak 3 hari",st.streak>=3],["🏆 Streak 7 hari",st.streak>=7],["✍️ 10.000 kata",st.words>=10000]];
document.getElementById("statsBody").innerHTML=
'<div class="stat-grid">'+
[["Percakapan",st.convs],["Pesan",st.msgs],["Kata",st.words.toLocaleString("id-ID")],["Gambar",st.imgs],["Berbintang",st.stars],["Streak hari",st.streak]].map(function(x){
return '<div class="stat-card"><b>'+x[1]+'</b>'+x[0]+'</div>'; }).join("")+'</div>'+
'<h3 style="margin:10px 0">Pencapaian</h3><div class="achieve">'+
ach.map(function(a){ return '<span class="'+(a[1]?"":"locked")+'">'+a[0]+(a[1]?" ✓":" 🔒")+'</span>'; }).join("")+'</div>';
openModal("statsModal");
};
/* bookmark */
document.getElementById("btnBookmarks").onclick=function(){
var body=document.getElementById("bookmarksBody"); body.innerHTML="";
var found=[];
conversations.forEach(function(c){ c.messages.forEach(function(m,idx){ if(m.bookmarked) found.push({c:c,m:m,idx:idx}); }); });
if(!found.length) body.innerHTML='<p style="color:var(--muted)">Belum ada pesan berbintang. Tap ☆ Bintang di jawaban Xen AI.</p>';
found.reverse().forEach(function(f){
var b=document.createElement("button"); b.className="global-hit";
b.innerHTML="⭐ "+escapeHtml((f.m.text||f.m.prompt||"").slice(0,160))+"<small>"+escapeHtml(f.c.title||"Chat")+"</small>";
b.onclick=function(){ activeId=f.c.id; saveConvs(); renderSidebar(); renderChat();
document.getElementById("bookmarksModal").classList.remove("open"); closeSidebarMobile(); };
body.appendChild(b);
});
openModal("bookmarksModal");
};
/* pencarian global */
function renderGlobalSearch(q){
var body=document.getElementById("globalSearchBody"); body.innerHTML="";
if(!q){ body.innerHTML='<p style="color:var(--muted)">Ketik kata kunci untuk mencari di semua percakapan.</p>'; return; }
var hits=[];
conversations.forEach(function(c){ c.messages.forEach(function(m){
if((m.text||"").toLowerCase().indexOf(q)!==-1) hits.push({c:c,m:m});
});});
if(!hits.length){ body.innerHTML='<p style="color:var(--muted)">Tidak ketemu di percakapan mana pun.</p>'; return; }
hits.slice(0,40).forEach(function(h){
var b=document.createElement("button"); b.className="global-hit";
b.innerHTML=escapeHtml((h.m.text||"").slice(0,180))+"<small>"+escapeHtml(h.c.title||"Chat")+" • "+(h.m.role==="user"?"Kamu":"Xen AI")+"</small>";
b.onclick=function(){ activeId=h.c.id; saveConvs(); renderSidebar(); renderChat();
document.getElementById("globalSearchModal").classList.remove("open"); closeSidebarMobile(); };
body.appendChild(b);
});
}
document.getElementById("btnGlobalSearch").onclick=function(){
openModal("globalSearchModal"); renderGlobalSearch("");
setTimeout(function(){ document.getElementById("globalSearchInput").focus(); },60);
};
document.getElementById("globalSearchInput").addEventListener("input",function(e){
renderGlobalSearch(e.target.value.trim().toLowerCase());
});
["statsModal","bookmarksModal","globalSearchModal","tourModal"].forEach(function(id){
var el=document.getElementById(id);
el.addEventListener("click",function(e){ if(e.target===el) el.classList.remove("open"); });
});
/* ekspor PDF via print */
document.getElementById("btnPrintPdf").onclick=function(){
setStatus("Membuka dialog print — pilih \"Simpan sebagai PDF\".");
setTimeout(function(){ window.print(); },150);
};
/* tur onboarding */
var TOUR=[
"👋 Halo! Aku <b>Xen AI</b>, buatan <b>Nelzz</b> 👑. Ada <b>16 mode</b>: Umum, Coding, Guru, Gambar, Sehat, Bisnis, Musik, Cerita, sampai 🔥 Toxic.",
"🎤 Tap mikrofon buat ngomong langsung, dan aku bisa jawab pakai suara. Coba juga perintah <b>/hitung 12*8</b> atau <b>/gambar kucing astronot</b>.",
"⭐ Tandai jawaban bagus pakai Bintang, cari semua chat pakai 🌐, dan atur nama panggilan + gaya jawaban di ⚙️ Pengaturan. Selamat ngobrol!"
];
var tourStep=0;
function showTour(){
tourStep=0;
document.getElementById("tourBody").innerHTML=TOUR[0];
document.getElementById("btnTourNext").textContent="Lanjut ➤";
openModal("tourModal");
}
document.getElementById("btnTour").onclick=showTour;
document.addEventListener("xen-enter-chat",function(){ if(!lsGet("xenai_tour_done")&&!conversations.some(function(c){return c.messages.length;})) setTimeout(showTour,700); });
document.getElementById("btnTourNext").onclick=function(){
tourStep++;
if(tourStep>=TOUR.length){
document.getElementById("tourModal").classList.remove("open");
lsSet("xenai_tour_done","1");
input.focus(); return;
}
document.getElementById("tourBody").innerHTML=TOUR[tourStep];
if(tourStep===TOUR.length-1) document.getElementById("btnTourNext").textContent="Mulai ngobrol 🚀";
};
if(location.hash==="#chat" && !lsGet("xenai_tour_done") && !conversations.some(function(c){return c.messages.length;})){
setTimeout(showTour, 900);
}
/* wake phrase "Xen" */
var wakeRec=null;
function stopWake(){ if(wakeRec){ try{wakeRec.onend=null; wakeRec.stop();}catch(e){} wakeRec=null; } }
function startWake(){
if(!prefs.wakePhrase || !Recognition || listening || busy) return;
stopWake();
wakeRec=new Recognition();
wakeRec.lang="id-ID"; wakeRec.interimResults=true; wakeRec.continuous=true;
wakeRec.onresult=function(ev){
var txt="";
for(var i=ev.resultIndex;i<ev.results.length;i++) txt+=ev.results[i][0].transcript;
if(/\bxen\b/i.test(txt)){
stopWake();
setStatus("👂 Xen dipanggil! Ngomong sekarang…");
setTimeout(function(){ if(!listening) btnMic.click(); },250);
}
};
wakeRec.onerror=function(ev){ if(ev&&(ev.error==="not-allowed"||ev.error==="service-not-allowed")){ prefs.wakePhrase=false; savePrefs(); var wc=document.getElementById("wakeChk"); if(wc)wc.checked=false; stopWake(); setStatus("Wake phrase mati: izin mikrofon ditolak browser."); } };
wakeRec.onend=function(){ if(prefs.wakePhrase && !listening && !busy) setTimeout(startWake,1200); };
try{ wakeRec.start(); }catch(e){}
}
var wakeChk=document.getElementById("wakeChk"); wakeChk.checked=!!prefs.wakePhrase;
wakeChk.onchange=function(){
prefs.wakePhrase=wakeChk.checked; savePrefs();
if(prefs.wakePhrase){ setStatus('👂 Wake phrase menyala: ucapkan "Xen" untuk mulai ngomong (butuh izin mikrofon, Chrome/Edge).'); startWake(); }
else { stopWake(); setStatus("Wake phrase dimatikan."); }
};
/* wake phrase mulai setelah gestur pengguna pertama */
document.addEventListener("pointerdown",function(){ if(prefs.wakePhrase) startWake(); },{once:true});

/* ---------- Init ---------- */
renderTheme();
renderVoiceBtn();
if (!conversations.length) newConv();
else { ensureConv(); renderSidebar(); renderChat(); }
autoGrow();
})();

;
/* ===== Premium extras: draft, counter, scroll, sapaan, salin cepat ===== */
(function(){
var input=document.getElementById("input"),scroll=document.getElementById("chatScroll");
if(input){
var cc=document.createElement("span");cc.id="charCount";cc.title="Jumlah karakter";
var hint=document.getElementById("micHint");if(hint&&hint.parentNode)hint.parentNode.insertBefore(cc,hint.nextSibling);
var draft="";try{draft=localStorage.getItem("xenai_draft_v1")||"";}catch(e){}
if(draft&&!input.value){input.value=draft;input.dispatchEvent(new Event("input",{bubbles:true}));}
function upd(){cc.textContent=input.value.length?input.value.length+"/4000":"";try{localStorage.setItem("xenai_draft_v1",input.value);}catch(e){}}
input.addEventListener("input",upd);upd();
var send=document.getElementById("btnSend");
if(send)send.addEventListener("click",function(){setTimeout(function(){if(!input.value)lsDel("xenai_draft_v1");upd();},80);});
}
var btn=document.createElement("button");btn.id="btnScrollBottom";btn.type="button";btn.textContent="↓";btn.title="Ke pesan terbaru";btn.setAttribute("aria-label","Ke pesan terbaru");
document.body.appendChild(btn);
if(scroll){
scroll.addEventListener("scroll",function(){btn.classList.toggle("show",scroll.scrollHeight-scroll.scrollTop-scroll.clientHeight>420);},{passive:true});
btn.addEventListener("click",function(){scroll.scrollTo({top:scroll.scrollHeight,behavior:"smooth"});});
}
function copyText(t){if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(t);return new Promise(function(res,rej){var ta=document.createElement("textarea");ta.value=t;ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);ta.select();try{document.execCommand("copy");res();}catch(err){rej(err);}ta.remove();});}
function greet(){
var badge=document.querySelector(".hero .badge");if(!badge||badge.dataset.premium)return;badge.dataset.premium="1";
var h=new Date().getHours(),g=h<4?"Selamat malam":h<11?"Selamat pagi":h<15?"Selamat siang":h<19?"Selamat sore":"Selamat malam";
badge.textContent=g+" — 16 mode, streaming, siap dipakai";
}
var _go=new MutationObserver(function(){greet();var b=document.querySelector(".hero .badge");if(b&&b.dataset.premium)_go.disconnect();});_go.observe(document.getElementById("chatInner")||document.body,{childList:true,subtree:true});greet();
})();

;
/* Menu overflow topbar */
(function(){
var btn=document.getElementById("btnOverflow"),panel=document.getElementById("topOverflow");
if(!btn||!panel)return;
function setOpen(open){panel.classList.toggle("open",open);btn.setAttribute("aria-expanded",open?"true":"false");}
btn.addEventListener("click",function(e){e.stopPropagation();setOpen(!panel.classList.contains("open"));});
panel.addEventListener("click",function(e){e.stopPropagation();});
document.addEventListener("click",function(){setOpen(false);});
document.addEventListener("keydown",function(e){if(e.key==="Escape")setOpen(false);});
["btnSettings","btnReading","btnFind","btnFullscreen"].forEach(function(id){
var el=document.getElementById(id);
if(el)el.addEventListener("click",function(){setOpen(false);});
});
})();

;
/* UI bersih: buang emoji dari tombol & pilihan utama (per text-node, struktur span aman) */
(function(){
function clean(t){return t.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2B50}\u{203C}\u{2049}]/gu,"").replace(/\s{2,}/g," ");}
document.querySelectorAll(".topbar button,.side-actions button,.btn-new,.composer-bar button,.update-banner button").forEach(function(b){
 var walker=document.createTreeWalker(b,NodeFilter.SHOW_TEXT),nodes=[];
 while(walker.nextNode())nodes.push(walker.currentNode);
 nodes.forEach(function(n){ n.nodeValue=clean(n.nodeValue); });
});
document.querySelectorAll("select option").forEach(function(o){o.textContent=clean(o.textContent).trim();});
})();


;
/* ===== PREMIUM: landing/portofolio, routing, ikon mode, 3D tilt ===== */
(function(){
var landing=document.getElementById("landing");
if(!landing)return;
var MODES=[
["umum","i-chat","Umum","Ngobrol santai, tanya apa aja."],
["coding","i-code","Coding","Bantu nulis, debug, dan jelasin kode."],
["penulis","i-pen","Penulis","Cerita, esai, caption, sampai puisi."],
["guru","i-book","Guru","Jelasin pelajaran pelan-pelan."],
["gambar","i-image","Buat Gambar","Generate gambar dari prompt kamu."],
["mikir","i-brain","Mikir Mendalam","Bedah masalah langkah demi langkah."],
["roleplay","i-mask","Roleplay","Main peran jadi karakter apa pun."],
["terjemah","i-globe","Penerjemah","Terjemah antar bahasa dengan natural."],
["ringkas","i-list","Ringkas","Teks panjang jadi poin penting."],
["ide","i-bulb","Ide Konten","Ide video, hook, dan skrip konten."],
["game","i-game","Teman Mabar","Strategi game dan teman tongkrongan."],
["sehat","i-heart","Tanya Sehat","Info kesehatan umum, bukan pengganti dokter."],
["bisnis","i-coin","Bisnis & Uang","Ide usaha, marketing, dan keuangan."],
["musik","i-music","Lirik & Musik","Bikin lirik dan bahas musik."],
["cerita","i-story","Cerita & Dongeng","Dongeng dan cerita sebelum tidur."],
["toxic","i-flame","Toxic","Galak, sarkas, nge-roast — tetap benar."]];
var grid=document.getElementById("lpModeGrid");
if(grid){
 grid.classList.add("lp-mode-grid-keep");
 MODES.forEach(function(m){
  var b=document.createElement("button");
  b.type="button";b.className="lp-card lp-mode tilt reveal";b.dataset.mode=m[0];
  b.setAttribute("aria-label","Masuk chat mode "+m[2]);
  b.innerHTML='<svg class="ic" aria-hidden="true"><use href="#'+m[1]+'"/></svg><h3></h3><p></p>';
  b.querySelector("h3").textContent=m[2];
  b.querySelector("p").textContent=m[3];
  b.addEventListener("click",function(){enterChat(m[0]);});
  grid.appendChild(b);
 });
}
function setView(chat){
 document.body.classList.toggle("view-chat",chat);
 document.body.classList.toggle("view-landing",!chat);
 if(chat){var inp=document.getElementById("input");if(inp&&window.innerWidth>760)inp.focus();
  if(!setView._tourChecked){setView._tourChecked=true;document.dispatchEvent(new Event("xen-enter-chat"));}}
 else{landing.scrollTop=0;}
}
function enterChat(mode){
 if(mode){
  var sel=document.getElementById("modeSel");
  if(sel&&sel.value!==mode){sel.value=mode;sel.dispatchEvent(new Event("change",{bubbles:true}));}
 }
 if(location.hash!=="#chat")history.pushState(null,"","#chat");
 setView(true);
}
function goHome(){
 if(location.hash!=="#beranda")history.pushState(null,"","#beranda");
 setView(false);
}
document.querySelectorAll("[data-enter-chat]").forEach(function(el){
 el.addEventListener("click",function(){enterChat(null);});
});
document.querySelectorAll("[data-go]").forEach(function(el){
 el.addEventListener("click",function(e){
  e.preventDefault();
  var t=document.getElementById(el.dataset.go);
  if(t)t.scrollIntoView({behavior:reduced()?"auto":"smooth",block:"start"});
 });
});
var home=document.getElementById("btnHome");
if(home)home.addEventListener("click",goHome);
window.addEventListener("hashchange",function(){setView(location.hash==="#chat");});
setView(location.hash==="#chat");
/* reveal saat scroll */
function reduced(){return window.matchMedia("(prefers-reduced-motion: reduce)").matches;}
var io=("IntersectionObserver" in window&&!reduced())?new IntersectionObserver(function(es){
 es.forEach(function(en){if(en.isIntersecting){en.target.classList.add("in");io.unobserve(en.target);}});
},{root:landing,threshold:.12}):null;
document.querySelectorAll(".reveal").forEach(function(el){
 if(io)io.observe(el);else el.classList.add("in");
});
/* 3D: tilt kartu + parallax logo X (pointer halus saja, ringan di HP) */
var fine=window.matchMedia("(hover: hover) and (pointer: fine)").matches;
if(fine&&!reduced()){
 document.querySelectorAll(".tilt").forEach(function(card){
  card.addEventListener("pointermove",function(e){
   var r=card.getBoundingClientRect();
   var x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
   card.style.transform="perspective(900px) rotateY("+(x*10).toFixed(2)+"deg) rotateX("+(-y*10).toFixed(2)+"deg) translateY(-3px)";
  });
  card.addEventListener("pointerleave",function(){card.style.transform="";});
 });
 var stage=document.querySelector(".lp-stage"),x3d=document.getElementById("lpX3d");
 if(stage&&x3d){
  stage.addEventListener("pointermove",function(e){
   var r=stage.getBoundingClientRect();
   var x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
   x3d.style.transform="rotateY("+(x*22).toFixed(2)+"deg) rotateX("+(-y*18).toFixed(2)+"deg)";
  });
  stage.addEventListener("pointerleave",function(){x3d.style.transform="";});
 }
}
})();
