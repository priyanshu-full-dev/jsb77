import axios from "axios";
import {
  getStoredUserSnapshot,
  isDemoSession,
} from "./virtualCasinoService";

const trimSlash = (value) => String(value || "").trim().replace(/\/+$/, "");

export function getSlotsApiBase() {
  if (import.meta.env?.DEV) return "";

  const configured = import.meta.env?.PROD
    ? import.meta.env?.VITE_API_BASE_URL_PROD || import.meta.env?.VITE_API_BASE_URL
    : import.meta.env?.VITE_API_BASE_URL_DEV || import.meta.env?.VITE_API_BASE_URL;

  if (configured) return trimSlash(configured).replace(/\/api$/i, "");

  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return "http://localhost:8000";
    }
    return trimSlash(window.location.origin);
  }

  return "http://localhost:8000";
}

export function getOrCreateSlotDemoSessionId() {
  if (typeof window === "undefined" || !window.sessionStorage) {
    return "player";
  }
  try {
    let id = window.sessionStorage.getItem("nexo_slot_demo_id");
    if (!id) {
      id = `guest_${Math.random().toString(36).slice(2, 10)}`;
      window.sessionStorage.setItem("nexo_slot_demo_id", id);
    }
    return id;
  } catch {
    return "player";
  }
}

export async function fetchSlotGames() {
  const baseUrl = getSlotsApiBase();
  try {
    const response = await axios.get(`${baseUrl}/api/slots/games`, {
      timeout: 8000,
    });
    if (Array.isArray(response.data?.games) && response.data.games.length > 0) {
      return response.data.games;
    }
  } catch {
    // Fallback to public NexoRNG catalog endpoint if backend proxy is unreachable
  }

  const publicRes = await axios.get("https://slots.igambliglobal.us/api/v1/games", {
    timeout: 8000,
  });
  return Array.isArray(publicRes.data?.games) ? publicRes.data.games : [];
}

export async function fetchSlotBalance(authToken) {
  const snapshot = getStoredUserSnapshot();
  const activeToken =
    authToken ||
    snapshot.token ||
    (isDemoSession(snapshot) ? "demo_token" : "");

  if (!activeToken) return null;

  const baseUrl = getSlotsApiBase();
  const response = await axios.get(`${baseUrl}/api/slots/balance`, {
    headers: {
      Authorization: `Bearer ${activeToken}`,
      X_Panel_Type: "user",
    },
    timeout: 6000,
  });
  return response.data?.data || null;
}

export async function launchSlotGame({ gameId, returnUrl = "", authToken } = {}) {
  const snapshot = getStoredUserSnapshot();
  const demo = isDemoSession(snapshot);
  const activeToken = demo
    ? "demo_token"
    : authToken || snapshot.token || "";

  if (!activeToken) {
    throw new Error("Please log in to play Slot games.");
  }

  const baseUrl = getSlotsApiBase();
  const response = await axios.post(
    `${baseUrl}/api/slots/launch`,
    {
      gameId: String(gameId || "").trim(),
      returnUrl:
        returnUrl ||
        (typeof window !== "undefined" ? `${window.location.origin}/home` : ""),
      ...(demo ? { demoSessionId: getOrCreateSlotDemoSessionId() } : {}),
    },
    {
      headers: {
        Authorization: `Bearer ${activeToken}`,
        "Content-Type": "application/json",
        X_Panel_Type: "user",
      },
      timeout: 12000,
    },
  );

  return response.data;
}

export async function fetchSlotRoundDeclaration(roundId, authToken) {
  const snapshot = getStoredUserSnapshot();
  const activeToken = authToken || snapshot.token || "";
  if (!roundId || !activeToken) return null;

  const baseUrl = getSlotsApiBase();
  const response = await axios.get(
    `${baseUrl}/api/slots/round/${encodeURIComponent(roundId)}`,
    {
      headers: {
        Authorization: `Bearer ${activeToken}`,
        X_Panel_Type: "user",
      },
      timeout: 6000,
    },
  );
  return response.data;
}
