import { useCallback, useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Navbar } from "./components/Navbar";
import { AboutPage } from "./pages/AboutPage";
import { BuildDetailsPage } from "./pages/BuildDetailsPage";
import { HomePage } from "./pages/HomePage";
import type { JenkinsStatusResponse } from "./types/ci";

export function App() {
  const [backendHealthy, setBackendHealthy] = useState(true);
  const [jenkinsConnected, setJenkinsConnected] = useState(false);

  const handleStatusChange = useCallback(
    (status: JenkinsStatusResponse | null, healthy: boolean) => {
      setBackendHealthy(healthy);
      setJenkinsConnected(Boolean(status?.connected && status?.authenticated));
    },
    []
  );

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#0b0f17] text-slate-100">
        <Navbar backendHealthy={backendHealthy} jenkinsConnected={jenkinsConnected} />
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <Routes>
            <Route path="/" element={<HomePage onStatusChange={handleStatusChange} />} />
            <Route path="/builds/:buildNumber" element={<BuildDetailsPage />} />
            <Route path="/about" element={<AboutPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
