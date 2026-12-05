import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { displayAuthModal } from "../../../redux/slices/authModalSlice";
import {
  resolveVirtualCasinoLaunchUrl,
  getNexorngDirectLaunchUrl,
  getStoredUserSnapshot,
  isDemoSession,
} from "../services/virtualCasinoService";
import {
  getNexorngGameCode,
  isNexorngDomainAllowed,
} from "../components/CasinoHome/nexorngGamesData";

const CasinoLobby = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const rawGameId = searchParams.get("gameId") || searchParams.get("url") || "";
  const [resolvedUrl, setResolvedUrl] = useState(() => {
    if (rawGameId.startsWith("http://") || rawGameId.startsWith("https://")) {
      return rawGameId;
    }
    return "";
  });
  const [loading, setLoading] = useState(!resolvedUrl);
  const [errorMsg, setErrorMsg] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const isLoggedIn = useSelector((state) => state?.user?.isLoggedIn);
  const token = useSelector((state) => state?.user?.token);
  const dispatch = useDispatch();

  useEffect(() => {
    if (!isNexorngDomainAllowed()) {
      navigate("/cricket", { replace: true });
      return;
    }

    if (!isLoggedIn && !token) {
      dispatch(displayAuthModal("login"));
      navigate(-1);
      return;
    }

    const handlePopState = () => {
      navigate(-1);
    };

    window.history.pushState({ casinoLobby: true }, "", window.location.href);
    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [isLoggedIn, token, dispatch, navigate]);

  useEffect(() => {
    let active = true;
    if (!resolvedUrl && rawGameId) {
      setLoading(true);
      setErrorMsg("");
      const code = getNexorngGameCode(rawGameId) || rawGameId || "vimaanlive";
      resolveVirtualCasinoLaunchUrl({
        gameId: code,
        returnUrl: window.location.origin,
      })
        .then((url) => {
          if (active && url) {
            setResolvedUrl(url);
          }
        })
        .catch((err) => {
          console.error("CasinoLobby URL resolution failed:", err);
          if (!active) return;
          if (isDemoSession(getStoredUserSnapshot())) {
            setResolvedUrl(
              getNexorngDirectLaunchUrl(code, true, window.location.origin),
            );
          } else {
            setErrorMsg(
              err?.response?.data?.message ||
                err?.message ||
                "Unable to launch game with your real account. Please try again.",
            );
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }
    return () => {
      active = false;
    };
  }, [rawGameId, resolvedUrl, retryCount]);

  if (!rawGameId && !resolvedUrl) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-black text-white text-sm">
        Game URL missing. Please launch the game again.
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[999999] h-screen h-[100dvh] w-screen w-full bg-black overflow-hidden select-none">
      {/* Sleek Floating Exit Button */}

      {/* No TopHeader and No MobileBottomNavbar - 100% Full Screen */}
      {loading ? (
        <div className="flex h-full w-full flex-col items-center justify-center bg-black text-white">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/20 border-t-amber-400" />
          <p className="mt-3 text-xs font-semibold text-white/70">Connecting to game...</p>
        </div>
      ) : errorMsg ? (
        <div className="flex h-full w-full flex-col items-center justify-center bg-black px-4 text-center text-white">
          <p className="max-w-md text-sm font-semibold text-red-400">{errorMsg}</p>
          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setRetryCount((c) => c + 1)}
              className="rounded-md bg-amber-400 px-4 py-2 text-xs font-extrabold text-black"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="rounded-md border border-white/20 px-4 py-2 text-xs font-bold text-white/80"
            >
              Back
            </button>
          </div>
        </div>
      ) : (
        <iframe
          key={resolvedUrl}
          src={resolvedUrl}
          title="Casino Lobby"
          allow="autoplay; fullscreen; screen-wake-lock"
          allowFullScreen
          className="block h-full w-full border-0 bg-black"
        />
      )}
    </div>
  );
};

export default CasinoLobby;
