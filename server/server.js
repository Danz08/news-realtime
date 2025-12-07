// server.js — Portal Berita Indonesia Realtime
import express from "express";
import cors from "cors";
import Parser from "rss-parser";
import { WebSocketServer } from "ws";

const app = express();
app.use(cors());
const PORT = 4000;

// RSS Parser (dengan User-Agent agar tidak diblok)
const parser = new Parser({
  headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
  timeout: 10000,
  customFields: { item: ["media:content", "enclosure"] },
});

// Daftar RSS publik dari media Indonesia
const FEEDS = [
  { url: "https://www.cnnindonesia.com/rss", source: "CNN Indonesia" },
  { url: "https://rss.tempo.co/", source: "Tempo.co" },
  { url: "https://www.antaranews.com/rss/terkini.xml", source: "Antara News" },
  { url: "https://www.sindonews.com/feed", source: "SindoNews" },
];

let allNews = [];
const seen = new Set();

// Ambil gambar dari RSS
function extractImage(item) {
  if (item.enclosure?.url) return item.enclosure.url;
  if (item["media:content"]?.["$"]?.url) return item["media:content"]["$"].url;
  const content = item.content || item["content:encoded"] || "";
  const match = content.match(/<img[^>]+src=['"]([^'"]+)['"]/i);
  return match ? match[1] : "https://via.placeholder.com/400x250?text=No+Image";
}

//Konversi waktu ke timestamp lokal
function toLocalTs(dateStr) {
  try {
    const d = dateStr ? new Date(dateStr) : new Date();
    return d.getTime();
  } catch {
    return Date.now();
  }
}

//Ambil berita dari semua feed
async function fetchAllFeeds() {
  console.log("Mengambil berita terbaru dari berbagai sumber...");
  try {
    for (const feedInfo of FEEDS) {
      try {
        const feed = await parser.parseURL(feedInfo.url);
        console.log(`Ambil ${feedInfo.source}: ${feed.items.length} berita`);

        for (const item of feed.items) {
          const id = item.link || item.guid || item.title;
          if (seen.has(id)) continue;
          seen.add(id);

          const ts = toLocalTs(item.pubDate || item.isoDate);
          allNews.unshift({
            id,
            title: item.title || "(Tanpa Judul)",
            body: (item.contentSnippet || item.content || "")
              .replace(/(<([^>]+)>)/gi, "")
              .trim(),
            image: extractImage(item),
            source: feedInfo.source,
            url: item.link || null,
            ts,
            publishedAt: new Date(ts).toLocaleString("id-ID"),
          });
        }
      } catch (err) {
        console.warn(` Gagal ambil feed dari ${feedInfo.source}:`, err.message);
      }
    }

    // Urutkan berdasarkan waktu terbaru
    allNews.sort((a, b) => b.ts - a.ts);
    console.log(` Total berita tersimpan: ${allNews.length}`);
  } catch (err) {
    console.error("Gagal mengambil feed:", err.message);
  }
}

//  Endpoint utama: ambil berita
app.get("/api/all-news", async (req, res) => {
  const offset = parseInt(req.query.offset) || 0;
  const limit = Math.min(parseInt(req.query.limit) || 15, 100);

  if (allNews.length === 0) await fetchAllFeeds();
  const items = allNews.slice(offset, offset + limit);
  res.json({ total: allNews.length, offset, limit: items.length, items });
});

//  Endpoint load-more (infinite scroll)
app.get("/api/load-more", async (req, res) => {
  const offset = parseInt(req.query.offset) || 0;
  const limit = Math.min(parseInt(req.query.limit) || 15, 100);

  if (allNews.length === 0) await fetchAllFeeds();
  if (offset >= allNews.length) await fetchAllFeeds();

  const items = allNews.slice(offset, offset + limit);
  res.json({ total: allNews.length, offset, limit: items.length, items });
});

//  Jalankan server
const server = app.listen(PORT, async () => {
  console.log(`Server berita berjalan di http://localhost:${PORT}`);
  await fetchAllFeeds();
});

//  WebSocket realtime
const wss = new WebSocketServer({ server });
wss.on("connection", (ws) => {
  console.log("WebSocket client tersambung");

  const top = allNews.slice(0, 5);
  ws.send(JSON.stringify({ type: "initial", items: top }));

  const ping = setInterval(() => {
    if (ws.readyState === ws.OPEN)
      ws.send(JSON.stringify({ type: "ping", ts: Date.now() }));
  }, 30000);

  ws.on("close", () => {
    clearInterval(ping);
    console.log("Client terputus");
  });
});

//  Update otomatis setiap 2 menit
setInterval(async () => {
  const before = allNews.length;
  await fetchAllFeeds();
  const after = allNews.length;

  if (after > before) {
    const newItems = allNews.slice(0, after - before);
    wss.clients.forEach((client) => {
      if (client.readyState === client.OPEN) {
        client.send(JSON.stringify({ type: "new", items: newItems }));
      }
    });
    console.log(` ${newItems.length} berita baru dikirim ke semua klien`);
  } else {
    console.log(" Tidak ada berita baru saat ini");
  }
}, 60 * 1000);
