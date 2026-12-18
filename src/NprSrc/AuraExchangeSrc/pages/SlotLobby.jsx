import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { displayAuthModal } from "../../../redux/slices/authModalSlice";
import { updateBalance } from "../../../redux/slices/accountSlice";
import { setUserData } from "../../../redux/slices/userSlice";
import { fetchuserdata } from "../../../api";
import { launchSlotGame } from "../services/slotsService";
import {
  getStoredUserSnapshot,
  isDemoSession,
} from "../services/virtualCasinoService";

function SlotLobby() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const gameId = searchParams.get("gameId") || "";
  const gameName = searchParams.get("name") || "Slot Game";

  const isLoggedIn = useSelector((state) => state?.user?.isLoggedIn);
  const token = useSelector((state) => state?.user?.token);
  const userData = useSelector((state) => state?.user?.userData);

  const [launchUrl, setLaunchUrl] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const userDataRef = useRef(userData);
  userDataRef.current = userData;

  const syncRealUserWallet = useCallback(async () => {
    const uid = userDataRef.current?._id;
    if (!uid || uid === "Demo") return;
    try {
      const res = await fetchuserdata(uid);
      if (res?.success && res?.data?.userdata) {
        dispatch(setUserData(res.data.userdata));
        const avail = Number(res.data.userdata.availableBalance || 0);
        const exp = Number(res.data.userdata.exposure || 0);
        dispatch(updateBalance(Math.max(0, Math.round((avail - exp) * 100) / 100)));
      }
    } catch {
      // ignore silent background sync errors
    }
  }, [dispatch]);

  const goHome = useCallback(() => {
    syncRealUserWallet();
    navigate("/home", { replace: true });
  }, [navigate, syncRealUserWallet]);

  useEffect(() => {
    const snapshot = getStoredUserSnapshot();
    const hasSession =
      Boolean(isLoggedIn || token || snapshot.isLoggedIn || snapshot.token) ||
      isDemoSession(snapshot);

    if (!hasSession) {
      dispatch(displayAuthModal("login"));
      navigate("/home", { replace: true });
      return;
    }

    const handlePopState = () => {
      goHome();
    };

    window.history.pushState({ slotLobby: true }, "", window.location.href);
    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
      syncRealUserWallet();
    };
  }, [isLoggedIn, token, dispatch, navigate, goHome, syncRealUserWallet]);

  useEffect(() => {
    let active = true;
    if (!gameId) {
      setErrorMsg("Game ID is missing. Please select a slot game again.");
      return () => {
        active = false;
      };
    }

    setErrorMsg("");

    launchSlotGame({
      gameId,
      returnUrl: `${window.location.origin}/home`,
      authToken: token,
    })
      .then((res) => {
        if (!active) return;
        const url = res?.data?.launchUrl;
        if (!url) {
          throw new Error(res?.message || "Slot launch URL was not returned.");
        }
        setLaunchUrl(url);
      })
      .catch((err) => {
        if (!active) return;
        console.error("SlotLobby launch failed:", err);
        setErrorMsg(
          err?.response?.data?.message ||
            err?.message ||
            "Unable to launch slot game. Please try again.",
        );
      });

    return () => {
      active = false;
    };
  }, [gameId, token, retryCount]);

  // Real-time postMessage Bridge per https://slots.igambliglobal.us/docs
  useEffect(() => {
    let expectedOrigin = "";
    if (launchUrl) {
      try {
        expectedOrigin = new URL(launchUrl).origin;
      } catch {
        expectedOrigin = "";
      }
    }

    const handleMessage = (e) => {
      if (!e?.data || !e.data.type) return;
      if (
        expectedOrigin &&
        e.origin &&
        e.origin !== expectedOrigin &&
        e.origin !== "https://slots.igambliglobal.us"
      ) {
        return;
      }

      const { type, payload } = e.data;
      if (type === "NEXO_BALANCE_UPDATE") {
        const nextBalance = Number(payload?.balance);
        if (Number.isFinite(nextBalance)) {
          dispatch(updateBalance(nextBalance));
          if (userDataRef.current?._id && userDataRef.current._id !== "Demo") {
            const exposure = Number(userDataRef.current?.exposure || 0);
            dispatch(
              setUserData({
                ...userDataRef.current,
                availableBalance: Math.round((nextBalance + exposure) * 100) / 100,
              }),
            );
          }
        }
      } else if (type === "NEXO_ROUND_RESULT") {
        const nextBalance = Number(payload?.balanceAfter ?? payload?.balance);
        if (Number.isFinite(nextBalance)) {
          dispatch(updateBalance(nextBalance));
        }
        syncRealUserWallet();
      }
    };

    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, [launchUrl, dispatch, syncRealUserWallet]);

  return (
    <div
      className="fixed inset-0 z-[999999] flex items-center justify-center bg-black overflow-hidden select-none"
      style={{ width: "100vw", height: "100dvh" }}
    >
      {errorMsg ? (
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
              onClick={goHome}
              className="rounded-md border border-white/20 px-4 py-2 text-xs font-bold text-white/80"
            >
              Back
            </button>
          </div>
        </div>
      ) : launchUrl ? (
        <iframe
          id="nexoSlotFrame"
          key={launchUrl}
          src={launchUrl}
          title={gameName}
          allow="autoplay; fullscreen; screen-wake-lock"
          onLoad={() => window.dispatchEvent(new Event("resize"))}
          className="block h-full w-full border-0 bg-black"
          style={{ width: "100%", height: "100%", display: "block", border: 0 }}
        />
      ) : null}
    </div>
  );
}

export default SlotLobby;
