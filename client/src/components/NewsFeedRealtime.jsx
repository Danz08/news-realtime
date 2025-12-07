import React, { useEffect, useRef, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export default function NewsFeedRealtime() {
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState("disconnected");
  const [paused, setPaused] = useState(false);
  const [filter, setFilter] = useState("");
  const [autoScroll, setAutoScroll] = useState(true);
  const [chartData, setChartData] = useState([]);
  const wsRef = useRef(null);
  const listRef = useRef(null);
  const reconnectRef = useRef(0);

  useEffect(() => {
    // 🚀 Fetch awal dari API
    fetch("http://localhost:4000/api/all-news")
      .then((r) => r.json())
      .then((data) => {
        if (data.items) {
          const mapped = data.items.map((a) => ({
            id: a.id,
            title: a.title,
            body: a.body,
            ts: a.ts || Date.now(),
            pubDate: a.pubDate,
            source: a.source,
          }));
          setMessages(mapped);
        }
      })
      .catch((err) => console.error("Fetch all-news failed:", err));

    // 🔌 WebSocket koneksi
    const connect = () => {
      setStatus("connecting");
      const ws = new WebSocket("ws://localhost:4000");
      wsRef.current = ws;

      ws.onopen = () => {
        setStatus("connected");
        reconnectRef.current = 0;
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.type === "news" && !paused) {
            const payload = msg.payload;
            setMessages((prev) => [payload, ...prev].slice(0, 500));

            // update grafik
            const label = new Date(payload.ts || Date.now()).toLocaleTimeString();
            setChartData((prev) => {
              const last = prev[0];
              if (last && last.name === label) {
                return [{ ...last, count: last.count + 1 }, ...prev.slice(1)];
              }
              return [{ name: label, count: 1 }, ...prev].slice(0, 30);
            });
          }
        } catch (e) {
          console.error("Malformed WS message", e);
        }
      };

      ws.onclose = () => {
        setStatus("disconnected");
        const delay = Math.min(30000, 1000 * Math.pow(2, reconnectRef.current));
        reconnectRef.current += 1;
        setTimeout(connect, delay);
      };

      ws.onerror = (err) => {
        console.error("WebSocket error", err);
        ws.close();
      };
    };

    connect();
    return () => wsRef.current && wsRef.current.close();
  }, [paused]);

  // Auto scroll
  useEffect(() => {
    if (autoScroll && listRef.current) listRef.current.scrollTop = 0;
  }, [messages, autoScroll]);

  const visible = messages.filter((m) => {
    if (!filter.trim()) return true;
    const q = filter.toLowerCase();
    return (
      (m.title && m.title.toLowerCase().includes(q)) ||
      (m.body && m.body.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-4">
      <div className="flex gap-2 items-center mb-4">
        <input
          className="flex-1 p-2 border rounded bg-gray-800 text-gray-200"
          placeholder="Filter keyword..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <button
          className="px-3 py-2 border rounded bg-gray-800 text-gray-200 hover:bg-gray-700"
          onClick={() => setPaused((p) => !p)}
        >
          {paused ? "Resume" : "Pause"}
        </button>
        <button
          className="px-3 py-2 border rounded bg-gray-800 text-gray-200 hover:bg-gray-700"
          onClick={() => setMessages([])}
        >
          Clear
        </button>
        <button
          className="px-3 py-2 border rounded bg-gray-800 text-gray-200 hover:bg-gray-700"
          onClick={() => setAutoScroll((a) => !a)}
        >
          AutoScroll: {autoScroll ? "On" : "Off"}
        </button>
        <div className="ml-4 text-sm text-gray-400">
          WS: <span className="font-mono">{status}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-gray-900 rounded shadow p-4 h-[520px] overflow-hidden flex flex-col">
          <div ref={listRef} className="flex-1 overflow-auto space-y-2 pr-2">
            {visible.length === 0 ? (
              <div className="text-center text-gray-500">No news yet...</div>
            ) : (
              visible.map((msg) => (
                <article
                  key={msg.id}
                  className="bg-gray-800 hover:bg-gray-700 rounded-xl p-4 transition-transform transform hover:-translate-y-1"
                >
                  <div className="flex justify-between items-start">
                    <h4 className="text-lg font-semibold text-blue-300">
                      {msg.title}
                    </h4>
                    <time className="text-xs text-gray-500">
  {msg.ts
    ? new Date(msg.ts).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '...'}
</time>

                  </div>
                  <p className="mt-1 text-gray-300">{msg.body}</p>
                  <p className="mt-2 text-xs text-gray-400 italic">
                    Sumber: {msg.source || "Tidak diketahui"}
                  </p>
                </article>
              ))
            )}
          </div>
        </div>

        <aside className="bg-gray-900 rounded shadow p-4 h-[520px]">
          <h4 className="text-sm font-medium mb-2 text-gray-200">
            Aktivitas Real-time
          </h4>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={[...chartData].reverse()}>
                <XAxis dataKey="name" hide />
                <YAxis allowDecimals={false} width={30} stroke="#94a3b8" />
                <Tooltip wrapperStyle={{ color: "#cbd5e1" }} />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 text-xs text-gray-400">
            Total buffered: {messages.length}
          </div>
        </aside>
      </div>
    </div>
  );
}
