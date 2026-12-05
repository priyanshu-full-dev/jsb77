/* eslint-disable react/prop-types */
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  fetchVirtualCasinoGames,
  openVirtualCasinoInNewTab,
} from "../../services/virtualCasinoService";
import { isNexorngDomainAllowed } from "./nexorngGamesData";
import { displayAuthModal } from "../../../../redux/slices/authModalSlice";

const CATEGORY_TABS = [
  { key: "all", label: "All" },
  { key: "crash", label: "Crash" },
  { key: "arcade", label: "Arcade" },
  { key: "cards", label: "Cards" },
  { key: "dice", label: "Dice" },
  { key: "roulette", label: "Roulette" },
];

function VirtualCasinoGames({ searchQuery = "" }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const isLoggedIn = useSelector((state) => state.user.isLoggedIn);
  const userData = useSelector((state) => state.user.userData);
  const loggedInType = useSelector((state) => state.user.loggedInType);
  const token = useSelector((state) => state.user.token);

  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("all");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const list = await fetchVirtualCasinoGames();
        if (active) setGames(Array.isArray(list) ? list : []);
      } catch (error) {
        console.error("Failed to fetch Virtual Casino games:", error);
        if (active) {
          toast.error("Unable to load Virtual Casino games. Ensure backend is running.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const filteredGames = useMemo(() => {
    const query = String(searchQuery || "").trim().toLowerCase();
    return games.filter((g) => {
      const catMatch =
        selectedCategory === "all" ||
        String(g?.category || "").toLowerCase() === selectedCategory;
      const searchMatch =
        !query ||
        String(g?.name || "").toLowerCase().includes(query) ||
        String(g?.category || "").toLowerCase().includes(query) ||
        String(g?.id || "").toLowerCase().includes(query);
      return catMatch && searchMatch;
    });
  }, [games, selectedCategory, searchQuery]);

  const handleLaunch = (game) => {
    if (!isLoggedIn) {
      dispatch(displayAuthModal("login"));
      return;
    }

    const code = game?.code || game?.id || "vimaanlive";
    if (isNexorngDomainAllowed()) {
      navigate(`/casino-lobby?gameId=${encodeURIComponent(code)}`);
    } else {
      openVirtualCasinoInNewTab({
        gameId: game?.id || "",
        gameName: game?.name || "Virtual Casino",
        navigate,
        dispatch,
        isLoggedIn,
        userData,
        loggedInType,
        token,
      });
    }
  };

  return (
    <div
      className="main-con w-full h-full overflow-y-auto pb-6 bg-contain bg-fixed px-2.5 py-3 min-h-[55vh]"
      style={{
        backgroundImage: "url('/aura/casinobg.png')",
        backgroundSize: "contain",
        backgroundAttachment: "fixed",
      }}
    >


      {loading ? (
        <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-6 lg:grid-cols-8 gap-2.5">
          {Array.from({ length: 12 }).map((_, idx) => (
            <div
              key={idx}
              className="h-[140px] sm:h-[175px] rounded-[10px] bg-white/10 animate-pulse"
            />
          ))}
        </div>
      ) : filteredGames.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-white/75 text-sm">
          No Virtual Casino games available.
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-6 lg:grid-cols-9 gap-2.5 gap-y-3.5">
          {filteredGames.map((game) => (
            <button
              key={game.id}
              type="button"
              onClick={() => handleLaunch(game)}
              className="relative aspect-square rounded-[12px] flex flex-col w-full h-[143px] justify-end transition-transform transform"
              style={{
                background:
                  game.cardColor ||
                  "linear-gradient(145deg, #0a1a2e 0%, #1a3a5c 50%, #2d7dd2 100%)",
              }}
            >
              <img src={`https://launch.nexorng.com/cards/${game.code}/thumb-anim.webp`} alt=""
                decoding="async"
                className="absolute inset-0 w-full h-[143px] object-cover rounded-[12px] bg-black cursor-pointer"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default VirtualCasinoGames;
