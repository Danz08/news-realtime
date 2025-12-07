import React, { useEffect, useState } from "react";
import NewsList from "./components/NewsList";

function App() {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("http://localhost:4000/api/all-news")
      .then((res) => res.json())
      .then((data) => setNews(data.items || []))
      .catch((err) => console.error("Fetch error:", err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-sky-50 to-slate-100 text-gray-800 px-6 py-10">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-extrabold mb-8 text-center text-sky-700">
          🌍 Berita Dunia Terkini
        </h1>

        {loading ? (
          <p className="text-center text-gray-500 animate-pulse">
            Memuat berita...
          </p>
        ) : news.length > 0 ? (
          <NewsList items={news} />
        ) : (
          <p className="text-center text-gray-500">Tidak ada berita ditemukan.</p>
        )}
      </div>
    </div>
  );
}

export default App;
