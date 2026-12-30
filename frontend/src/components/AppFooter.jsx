export default function AppFooter() {
  return (
    <footer className="border-t border-stone-200 bg-white/95">
      <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 text-xs leading-5 text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          Built by{" "}
          <a
            href="https://kevinkirui.engineer"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-emerald-800 underline decoration-emerald-700/40 underline-offset-2 transition hover:text-emerald-950 hover:decoration-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
          >
            Kevin Kirui
          </a>
        </p>
        <p>Public Kenyan health datasets for planning review only.</p>
      </div>
    </footer>
  )
}
