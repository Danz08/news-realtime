import React from "react";

function NewsList({ items }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
      {items.map((article, index) => {
        const date =
          article.ts && !isNaN(article.ts)
            ? new Date(article.ts).toLocaleString("id-ID", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })
            : "Tanggal tidak diketahui";

        return (
          <a
            key={index}
            href={article.id}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden border border-slate-200 hover:border-sky-300"
          >
            <div className="h-48 w-full overflow-hidden">
              <img
                src={article.image}
                alt={article.title}
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
              />
            </div>

            <div className="p-5 flex flex-col justify-between h-56">
              <div>
                <h2 className="text-lg font-semibold mb-2 text-slate-800 line-clamp-2">
                  {article.title || "Tanpa Judul"}
                </h2>

                <p className="text-sm text-gray-600 mb-4 line-clamp-3">
                  {article.body || "Tidak ada ringkasan."}
                </p>
              </div>

              <div className="flex justify-between items-center text-xs text-gray-500 mt-auto">
                <span>{date}</span>
                <span className="text-sky-600 font-medium">
                  {article.source}
                </span>
              </div>
            </div>
          </a>
        );
      })}
    </div>
  );
}

export default NewsList;
