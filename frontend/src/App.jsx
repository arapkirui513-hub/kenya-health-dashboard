import { lazy, Suspense } from "react"
import { BrowserRouter, Routes, Route } from "react-router-dom"
import AppFooter from "./components/AppFooter"

const Dashboard = lazy(() => import("./pages/Dashboard"))
const MapPage = lazy(() => import("./pages/MapPage"))
const CountyExplorer = lazy(() => import("./pages/CountyExplorer"))
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"))

function PageLoader() {
  return (
    <div className="min-h-screen bg-[#f6f5f0]">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-700">Loading page...</p>
        </div>
      </div>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col bg-[#f6f5f0]">
        <div className="flex-1">
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/map" element={<MapPage />} />
              <Route path="/county-explorer" element={<CountyExplorer />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </div>
        <AppFooter />
      </div>
    </BrowserRouter>
  )
}

export default App