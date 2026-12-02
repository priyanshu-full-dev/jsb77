import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { IoMdClose } from "react-icons/io";
import { subscribeToJoinMyBets } from "../../../../socketClient";
import { getUserId } from "../../../../utils/helper/commonSelectors";
import { getUnsettledBets } from "../../../../api";
import Bets from "../../../../CommonComponents/Svg/Bets";

const OpenBetsPage = () => {
  const navigate = useNavigate();
  const userId = useSelector(getUserId()) || localStorage.getItem("userId") || "";
  const reduxBets = useSelector((state) => state.bets?.bets) || [];
  const accountBets = useSelector((state) => state.account?.bets) || [];

  const [apiBets, setApiBets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [expandedEventId, setExpandedEventId] = useState(null);

  useEffect(() => {
    if (userId) {
      subscribeToJoinMyBets(userId);
    }
  }, [userId]);

  useEffect(() => {
    let active = true;
    const fetchOpen = async () => {
      try {
        setLoading(true);
        const res = await getUnsettledBets();
        const list = res?.data?.data || res?.data || [];
        if (active && Array.isArray(list)) {
          setApiBets(list);
        }
      } catch {
        // fallback to redux/socket bets
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchOpen();
    return () => {
      active = false;
    };
  }, []);

  const allOpenBets = useMemo(() => {
    const map = new Map();
    [...reduxBets, ...accountBets, ...apiBets].forEach((b) => {
      if (!b || typeof b !== "object") return;
      const key = String(b._id || `${b.eventId}-${b.marketId}-${b.selectionId}-${b.createdAt}`);
      if (!map.has(key)) {
        map.set(key, b);
      }
    });
    return Array.from(map.values());
  }, [reduxBets, accountBets, apiBets]);

  const groupedBets = useMemo(() => {
    return allOpenBets.reduce((acc, bet) => {
      const eventId = bet.eventId || bet.matchId || bet.event || "unknown";
      const market = bet.market || "Market";
      if (!acc[eventId]) {
        acc[eventId] = { event: bet.event || "Match", markets: {} };
      }
      if (!acc[eventId].markets[market]) {
        acc[eventId].markets[market] = [];
      }
      acc[eventId].markets[market].push(bet);
      return acc;
    }, {});
  }, [allOpenBets]);

  useEffect(() => {
    const keys = Object.keys(groupedBets);
    if (keys.length > 0 && expandedEventId === null) {
      setExpandedEventId(keys[0]);
    }
  }, [groupedBets, expandedEventId]);

  const handleEventClick = (eventId) => {
    setExpandedEventId(expandedEventId === eventId ? null : eventId);
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "-";
    const day = ("0" + date.getDate()).slice(-2);
    const month = ("0" + (date.getMonth() + 1)).slice(-2);
    const year = date.getFullYear();
    const hours = ("0" + date.getHours()).slice(-2);
    const minutes = ("0" + date.getMinutes()).slice(-2);
    return `${day}-${month}-${year} ${hours}:${minutes}`;
  };

  return (
    <div className="min-h-screen w-full bg-white text-black pb-10">
      {/* Header - Golden Yellow matching original */}
      <div
        className="w-full h-[46px] flex items-center justify-between pl-3 shadow-xs"
        style={{
          background: "linear-gradient(180deg, #FFCA28 0%, #F7A600 100%)",
        }}
      >
        <div className="flex items-center gap-2">
          <Bets width="20px" height="20px" />
          <h4 className="font-sans font-bold text-[16px] text-black">
            Open Bets
          </h4>
        </div>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="border-l border-black/15 h-[46px] w-[46px] flex items-center justify-center cursor-pointer hover:bg-black/5 transition"
          aria-label="Close Open Bets"
        >
          <IoMdClose className="text-[22px] text-black" />
        </button>
      </div>

      {/* Content */}
      {loading && Object.keys(groupedBets).length === 0 ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-8 h-8 border-4 border-[#2E4B5E] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : Object.keys(groupedBets).length > 0 ? (
        <ul>
          {Object.entries(groupedBets).map(([eventId, { event, markets }]) => (
            <div key={eventId}>
              <li
                onClick={() => handleEventClick(eventId)}
                className={`bg-light-bg dark:bg-dark-bg text-[#2789ce] text-[13px] font-bold leading-[1.6] py-2.5 px-3 pl-[26px] border-b border-[#536f83] relative flex items-center before:content-[''] before:absolute before:w-2.5 before:h-2.5 before:rounded-full before:bg-[#c5d0d8] before:border before:border-[#333333]/40 before:left-[8px] w-full cursor-pointer ${
                  expandedEventId === eventId ? "bg-gray-100" : ""
                }`}
              >
                <span className="pr-9 truncate">{event}</span>
                <div className="w-7 h-7 border border-gray-700 dark:border-light-bg rounded-sm flex items-center justify-center absolute right-2">
                  <svg
                    className="w-4 h-4 text-gray-800 dark:text-light-bg"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d={
                        expandedEventId === eventId
                          ? "M19 9l-7 7-7-7"
                          : "M9 5l7 7-7 7"
                      }
                    />
                  </svg>
                </div>
              </li>

              {expandedEventId === eventId && (
                <div className="OpenBets-sub bg-gray-100 px-2 py-2 space-y-2">
                  {Object.entries(markets).map(([market, marketBets]) => (
                    <div key={market} className="rounded overflow-hidden shadow-2xs">
                      <div className="bg-gradient-to-t from-[#243a48] to-[#2e4b5e] text-[12px] text-white py-1.5 px-2 font-bold">
                        <p>
                          {market === "Premium Cricket" ? "Sports Book" : market}
                        </p>
                      </div>
                      {marketBets.map((bet, index) => {
                        const isLay = String(bet.type || "").toLowerCase() === "lay";
                        return (
                          <div
                            key={bet._id || index}
                            className="w-full font-arial text-black"
                          >
                            <div className="flex">
                              <div
                                className={`flex w-[45%] text-[#3b5160] text-[11px] p-[3px_6px] ${
                                  isLay ? "bg-[#f7e7eb]" : "bg-[#d2e7f7]"
                                }`}
                              >
                                <p>{formatDate(bet.placeTime || bet.createdAt)}</p>
                              </div>
                              <div
                                className={`w-[55%] ${
                                  isLay ? "bg-[#f7e7eb]" : "bg-[#d2e7f7]"
                                }`}
                              >
                                <div className="flex text-[11px] font-bold text-[#333] justify-between py-[3px] px-1">
                                  <span className="min-w-[40px]">Odds</span>
                                  <span className="min-w-[40px] text-center">Stake</span>
                                  <span className="min-w-[90px] text-right">Profit (Liability)</span>
                                </div>
                              </div>
                            </div>

                            <div
                              className={`flex justify-between border-b py-1.5 px-1 ${
                                isLay
                                  ? "bg-[#f3dce2] border-b-[#d38e9c]"
                                  : "bg-[#beddf4] border-b-[#7da7c6]"
                              }`}
                            >
                              <div className="flex gap-2 items-center w-[45%]">
                                <span
                                  className={`text-black text-[11px] font-bold px-2 py-0.5 rounded-[3px] shrink-0 ${
                                    isLay ? "bg-[#faa9ba]" : "bg-[#72bbef]"
                                  }`}
                                >
                                  {bet.type}
                                </span>
                                <span className="text-[12px] font-bold overflow-hidden text-ellipsis whitespace-nowrap">
                                  {bet.selection}
                                </span>
                              </div>

                              <div className="flex w-[55%] justify-between items-center text-[12px] px-1">
                                <span className="min-w-[40px] font-semibold">
                                  {bet.market === "Fancy"
                                    ? `${bet?.price ?? bet?.oddsReq}/${bet?.size ?? bet?.laySize ?? 100}`
                                    : parseFloat(bet?.oddsReq || 0)}
                                </span>
                                <span className="text-center min-w-[40px] font-semibold">
                                  {parseFloat(bet?.stake || 0)}
                                </span>
                                <span className="min-w-[90px] text-right font-semibold">
                                  {`${parseFloat(bet?.favourMargin || 0).toFixed(0)} (-${parseFloat(bet?.againstMargin || 0).toFixed(0)})`}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </ul>
      ) : (
        <div className="text-center text-[14px] text-black dark:text-white mt-10 space-y-1">
          <p className="font-semibold">No bets placed</p>
          <p className="text-gray-600 text-[13px]">You have no open bets</p>
        </div>
      )}
    </div>
  );
};

export default OpenBetsPage;
