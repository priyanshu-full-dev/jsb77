/* eslint-disable react/prop-types */
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { displayAuthModal } from "../../../../redux/slices/authModalSlice";
import { fetchSlotGames } from "../../services/slotsService";
import {
  getStoredUserSnapshot,
  isDemoSession,
} from "../../services/virtualCasinoService";
import slotGamesData from "./slotGames.json";
import { useGradientColor } from "../../hooks/useThemeColors";

const LOCAL_FILE_BY_SLUG = slotGamesData.reduce((acc, item) => {
  const filename = String(item?.image || "").split("/").pop();
  if (filename) {
    const slug = filename.replace(/\.[^.]+$/, "").toLowerCase();
    acc[slug] = filename;
  }
  return acc;
}, {});

function resolveSlotCardImages(game) {
  const slug = String(game?.slug || "").trim().toLowerCase();
  const exactFilename = slug ? LOCAL_FILE_BY_SLUG[slug] : "";
  if (exactFilename) {
    return {
      primary: `https://slots.igambliglobal.us/cards/${exactFilename}`,
      fallback: `https://games.globalplay.in/pg-slot-media/thumbnails/2x2/${exactFilename}`,
    };
  }
  const thumb = String(game?.thumbnailUrl || game?.image || "").trim();
  const gifFallback = slug
    ? `https://slots.igambliglobal.us/cards/${slug}.gif`
    : thumb;
  return {
    primary: thumb || gifFallback,
    fallback: gifFallback,
  };
}

function SlotGames({ searchQuery = "" }) {
  const gradientColor = useGradientColor();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCard, setActiveCard] = useState(null);

  const isLoggedIn = useSelector((state) => state?.user?.isLoggedIn);
  const token = useSelector((state) => state?.user?.token);
  const { permissionList } = useSelector((state) => state.casinoPermission || {});

  const isTouchDevice =
    typeof window !== "undefined" && "ontouchstart" in window;

  const lockedProviders = useMemo(
    () =>
      (permissionList || [])
        .filter((p) => p?.type === "provider")
        .map((p) => String(p?.provider || "").trim().toLowerCase()),
    [permissionList],
  );

  const lockedGameIds = useMemo(
    () =>
      new Set(
        (permissionList || [])
          .filter((p) => p?.type === "game")
          .map((p) => String(p?.gameId || "").trim()),
      ),
    [permissionList],
  );

  const isSlotsProviderLocked =
    lockedProviders.includes("slot") ||
    lockedProviders.includes("slots") ||
    lockedProviders.includes("nexorng_slots");

  useEffect(() => {
    let active = true;
    const loadGames = async () => {
      try {
        setLoading(true);
        const list = await fetchSlotGames();
        if (active) {
          setGames(Array.isArray(list) ? list : []);
        }
      } catch (err) {
        console.error("Failed to fetch slot games:", err);
        if (active) {
          toast.error("Unable to load slot games right now.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadGames();
    return () => {
      active = false;
    };
  }, []);

  const filteredGames = useMemo(() => {
    const query = String(searchQuery || "").toLowerCase().trim();
    return games.filter((game) => {
      const gid = String(game?.gameId || game?.id || "").trim();
      if (!gid || lockedGameIds.has(gid)) return false;
      if (!query) return true;
      return (
        String(game?.name || "").toLowerCase().includes(query) ||
        String(game?.slug || "").toLowerCase().includes(query) ||
        gid.toLowerCase().includes(query)
      );
    });
  }, [games, searchQuery, lockedGameIds]);

  const handleCardClick = (e, game) => {
    e.stopPropagation();

    if (isSlotsProviderLocked || lockedGameIds.has(String(game?.gameId || ""))) {
      toast.error("Lock by upline");
      return;
    }

    const snapshot = getStoredUserSnapshot();
    const hasSession =
      Boolean(isLoggedIn || token || snapshot.isLoggedIn || snapshot.token) ||
      isDemoSession(snapshot);

    if (!hasSession) {
      dispatch(displayAuthModal("login"));
      return;
    }

    const gid = String(game?.gameId || game?.id || "").trim();
    const gname = String(game?.name || "Slot Game").trim();
    navigate(
      `/slot-lobby?gameId=${encodeURIComponent(gid)}&name=${encodeURIComponent(gname)}`,
    );
  };

  return (
    <div
      className="main-con w-full h-full lg:h-auto overflow-y-auto lg:overflow-visible pb-4 dark:bg-none bg-contain bg-fixed px-2 py-3 lg:pt-4 min-h-[50vh]"
      style={{
        backgroundImage: "url('/aura/casinobg.png')",
        backgroundSize: "contain",
        backgroundAttachment: "fixed",
        minHeight: "50vh",
      }}
    >
      {loading ? (
        <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-2.5 gap-y-3.5 lg:gap-3">
          {Array.from({ length: 12 }).map((_, idx) => (
            <div
              key={idx}
              className="relative aspect-square md:aspect-[3/4] rounded-[12px] flex flex-col w-full h-[143px] md:h-auto justify-end"
              style={{
                background: gradientColor,
                boxShadow: "0 5px 9px -3px #000000",
              }}
            />
          ))}
        </div>
      ) : filteredGames.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-white/80 text-sm font-semibold">
          No slot games available.
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-2.5 gap-y-3.5 lg:gap-3">
          {filteredGames.map((game, idx) => {
            const imgs = resolveSlotCardImages(game);
            return (
              <div
                key={game.gameId || game.id || idx}
                className={`relative aspect-square md:aspect-[3/4] rounded-[12px] flex flex-col w-full h-[143px] md:h-auto justify-end transition-transform transform ${
                  !isTouchDevice
                    ? "hover:scale-125 hover:border-black hover:border-[4px] hover:shadow-md hover:z-50 group"
                    : ""
                } ${
                  activeCard === idx
                    ? "z-50 border-black border-[4px] scale-125 shadow-md"
                    : ""
                }`}
                style={{
                  background: gradientColor,
                  boxShadow: "0 5px 9px -3px #000000",
                }}
                onClick={(e) => {
                  if (isTouchDevice) {
                    setActiveCard(activeCard === idx ? null : idx);
                  }
                  handleCardClick(e, game);
                }}
              >
                <img
                  src={imgs.primary}
                  alt={game.name || "slot game"}
                  loading={idx < 9 ? "eager" : "lazy"}
                  decoding="async"
                  onError={(e) => {
                    if (e.currentTarget.dataset.fallbackApplied) return;
                    e.currentTarget.dataset.fallbackApplied = "1";
                    if (imgs.fallback && e.currentTarget.src !== imgs.fallback) {
                      e.currentTarget.src = imgs.fallback;
                    }
                  }}
                  className="absolute inset-0 w-full h-[143px] md:h-full object-cover rounded-[12px] cursor-pointer"
                  onClick={(e) => handleCardClick(e, game)}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default SlotGames;
