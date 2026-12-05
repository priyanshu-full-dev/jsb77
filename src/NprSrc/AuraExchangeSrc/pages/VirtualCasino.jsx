import { useState } from "react";
import { useNavigate } from "react-router-dom";
import VirtualCasinoGames from "../components/CasinoHome/VirtualCasinoGames";

function VirtualCasino() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <div className="min-h-screen bg-[#0b0f19] text-white flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#111827] border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-3 py-1.5 rounded bg-white/10 hover:bg-white/20 text-xs font-bold"
          >
            Back
          </button>
          <h1 className="text-base sm:text-lg font-extrabold tracking-wide text-amber-400">
            Virtual Casino (Real Wallet)
          </h1>
        </div>

        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search games..."
          className="w-full sm:w-64 px-3 py-1.5 rounded-md bg-black/50 border border-white/15 text-sm text-white placeholder-white/40 focus:outline-none focus:border-amber-400"
        />
      </div>

      <div className="flex-1">
        <VirtualCasinoGames searchQuery={searchQuery} />
      </div>
    </div>
  );
}

export default VirtualCasino;
