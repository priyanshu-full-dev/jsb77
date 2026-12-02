import { useState, useEffect, useMemo } from "react";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { FaCheck } from "react-icons/fa";
import { placeBet as handleBetSave } from "../../../../socketClient";

import {
  updateAvailableBalance,
  updateExposureBalance,
} from "../../../../redux/slices/userSlice";

import ExposureToast from "../ExposureToast";
import Loader from "../../../../utils/Loader";

/**
 * 100% Exact Reverse-Engineered Cash Out from nice444.com (main.90f4e2ef39a68fdc.js)
 */

// Helper to calculate P/L map { [selectionId]: pnlValue } from placed bets
function calculatePnlMap(bets, runners, isBookmaker) {
  const pnlMap = {};
  runners.forEach((r) => {
    const id = String(r.selectionId);
    pnlMap[id] = 0;
  });

  bets.forEach((bet) => {
    const betSelId = String(bet.selectionId);
    const betType = String(bet?.type || bet?.betType || bet?.side || "").toUpperCase();
    const stake = Number(bet?.stake || 0);
    const odds = Number(bet?.odds || bet?.price || bet?.oddsReq || 0);
    let fav = Math.abs(Number(bet?.favourMargin ?? 0));
    let ag = Math.abs(Number(bet?.againstMargin ?? 0));

    if (fav === 0 && ag === 0 && stake > 0 && odds > 0) {
      if (isBookmaker) {
        fav = (odds * stake) / 100;
        ag = stake;
      } else {
        fav = (odds - 1) * stake;
        ag = stake;
      }
    }

    runners.forEach((r) => {
      const id = String(r.selectionId);
      if (id === betSelId) {
        if (betType === "BACK") {
          pnlMap[id] += fav;
        } else if (betType === "LAY") {
          pnlMap[id] -= ag;
        }
      } else {
        if (betType === "BACK") {
          pnlMap[id] -= ag;
        } else if (betType === "LAY") {
          pnlMap[id] += fav;
        }
      }
    });
  });

  for (const id in pnlMap) {
    pnlMap[id] = parseFloat(Number(pnlMap[id]).toFixed(2));
  }
  return pnlMap;
}

/**
 * 1. nice444's cashOutOnInterval (Match Odds - Decimal Format)
 */
function cashOutOnInterval(marketId, pnlMap, runnersList) {
  let minRunner = runnersList.reduce((min, r) => {
    if (!min) return r;
    return r.backOdds < min.backOdds ? r : min;
  }, null);

  if (!minRunner) return null;
  const favoriteSelectionId = String(minRunner.selectionId);

  if (minRunner.backOdds === 0 || minRunner.layOdds === 0) {
    return { error: "Cash Out is not possible on this odds." };
  }

  let favoritePnl = pnlMap[favoriteSelectionId] ?? 0;
  let hedgeStake = 0;
  let hedgePrice = 0;
  let hedgeSide = "";
  let cashoutProfit;

  const pnlValues = Object.values(pnlMap);
  const negativePnls = pnlValues.filter((pnl) => pnl < 0);

  if (negativePnls.length === 2 || negativePnls.length === 0) {
    const otherSelectionId = Object.keys(pnlMap).find(
      (id) => id !== favoriteSelectionId
    );
    const pnlDifference = Math.abs(pnlValues[0] - pnlValues[1]);

    if (favoritePnl > (pnlMap[otherSelectionId] ?? 0)) {
      hedgeStake = parseFloat(
        Number(pnlDifference / minRunner.layOdds).toFixed(2)
      );
      hedgePrice = minRunner.layOdds;
      hedgeSide = "LAY";
    } else {
      hedgeStake = parseFloat(
        Number(pnlDifference / minRunner.backOdds).toFixed(2)
      );
      hedgePrice = minRunner.backOdds;
      hedgeSide = "BACK";
    }
  } else {
    const sumAbsolutePnls = pnlValues.reduce(
      (sum, val) => sum + Math.abs(val),
      0
    );

    if (favoritePnl > 0) {
      hedgeStake = parseFloat(
        Number(sumAbsolutePnls / minRunner.layOdds).toFixed(2)
      );
      hedgePrice = minRunner.layOdds;
      hedgeSide = "LAY";
    } else {
      hedgeStake = parseFloat(
        Number(sumAbsolutePnls / minRunner.backOdds).toFixed(2)
      );
      hedgePrice = minRunner.backOdds;
      hedgeSide = "BACK";
    }
  }

  if (hedgeSide === "BACK") {
    cashoutProfit = (
      favoritePnl + Math.ceil(((100 * hedgePrice - 100) / 100) * hedgeStake)
    ).toFixed(2);
  }
  if (hedgeSide === "LAY") {
    cashoutProfit = (
      favoritePnl - Math.ceil(((100 * hedgePrice - 100) / 100) * hedgeStake)
    ).toFixed(2);
  }

  return {
    cashoutProfit,
    hedgeStake,
    hedgePrice,
    hedgeSide,
    favoriteSelectionId,
  };
}

/**
 * 2. nice444's cashOutOnIntervalBookmaker2 (Bookmaker Points/Percentage Format)
 */
function cashOutOnIntervalBookmaker2(marketId, pnlMap, runnersList) {
  let minRunner = runnersList.reduce((min, r) => {
    if (!min) return r;
    return r.backOdds < min.backOdds ? r : min;
  }, null);

  if (!minRunner) return null;
  const favoriteSelectionId = String(minRunner.selectionId);

  if (minRunner.backOdds === 0 || minRunner.layOdds === 0) {
    return { error: "Cash Out is not possible on this odds." };
  }

  let favoritePnl = pnlMap[favoriteSelectionId] ?? 0;
  let hedgeStake = 0;
  let hedgePrice = 0;
  let hedgeSide = "";
  let cashoutProfit;

  const pnlValues = Object.values(pnlMap);
  const negativePnls = pnlValues.filter((pnl) => pnl < 0);

  if (negativePnls.length === 2 || negativePnls.length === 0) {
    const otherSelectionId = Object.keys(pnlMap).find(
      (id) => id !== favoriteSelectionId
    );
    const pnlDifference = Math.abs(pnlValues[0] - pnlValues[1]);

    if (favoritePnl > (pnlMap[otherSelectionId] ?? 0)) {
      hedgeStake = parseFloat(
        Number(pnlDifference / (minRunner.layOdds / 100 + 1)).toFixed(2)
      );
      hedgePrice = minRunner.layOdds;
      hedgeSide = "LAY";
    } else {
      hedgeStake = parseFloat(
        Number(pnlDifference / (minRunner.backOdds / 100 + 1)).toFixed(2)
      );
      hedgePrice = minRunner.backOdds;
      hedgeSide = "BACK";
    }
  } else {
    const sumAbsolutePnls = pnlValues.reduce(
      (sum, val) => sum + Math.abs(val),
      0
    );

    if (favoritePnl > 0) {
      hedgeStake = parseFloat(
        Number(sumAbsolutePnls / (minRunner.layOdds / 100 + 1)).toFixed(2)
      );
      hedgePrice = minRunner.layOdds;
      hedgeSide = "LAY";
    } else {
      hedgeStake = parseFloat(
        Number(sumAbsolutePnls / (minRunner.backOdds / 100 + 1)).toFixed(2)
      );
      hedgePrice = minRunner.backOdds;
      hedgeSide = "BACK";
    }
  }

  if (hedgeSide === "BACK") {
    cashoutProfit = (favoritePnl + hedgePrice * (hedgeStake / 100)).toFixed(2);
  }
  if (hedgeSide === "LAY") {
    cashoutProfit = (favoritePnl - hedgePrice * (hedgeStake / 100)).toFixed(2);
  }

  return {
    cashoutProfit,
    hedgeStake,
    hedgePrice,
    hedgeSide,
    favoriteSelectionId,
  };
}

const CashOutAura = ({
  marketId,
  filteredBets = [],
  runningData = [],
  odds = [],
  runnerData = [],
  eventId,
  legueId,
  matchId,
  event,
  markettype = "Match Odds",
  market,
  sportName,
  DisMarketName,
  min = 100,
  max = 500000,
}) => {
  const dispatch = useDispatch();
  const [isActive, setIsActive] = useState(false);
  const [cashoutValue, setCashoutValue] = useState(null);
  const [cashOutAPIData, setCashOutAPIData] = useState(null);
  const [cashoutLoader, setCashoutLoader] = useState(false);

  const resolvedMin = Number.isFinite(Number(min))
    ? Number(min)
    : Number.isFinite(Number(market?.min))
      ? Number(market?.min)
      : Number.isFinite(Number(odds?.min))
        ? Number(odds?.min)
        : 100;

  const resolvedMax = Number.isFinite(Number(max))
    ? Number(max)
    : Number.isFinite(Number(market?.max))
      ? Number(market?.max)
      : Number.isFinite(Number(odds?.max))
        ? Number(odds?.max)
        : 500000;

  const isBookmaker =
    String(markettype || "").toLowerCase() === "bookmaker" ||
    String(markettype || "").toLowerCase() === "bookmakers-2" ||
    String(markettype || "").toLowerCase() === "bookmakers";

  // Normalize runner prices list
  const runnersList = useMemo(() => {
    const source =
      Array.isArray(runningData) && runningData.length > 0
        ? runningData
        : Array.isArray(odds)
          ? odds
          : [];

    return source.map((r) => {
      const backOdds = Number(
        r?.price?.back?.[0]?.price ??
        r?.ex?.availableToBack?.[0]?.price ??
        r?.back?.[0]?.price ??
        0
      );
      const layOdds = Number(
        r?.price?.lay?.[0]?.price ??
        r?.ex?.availableToLay?.[0]?.price ??
        r?.lay?.[0]?.price ??
        0
      );
      const runnerName =
        r?.runnerName ?? r?.selectionName ?? r?.name ?? String(r?.selectionId);

      return {
        selectionId: r?.selectionId,
        runnerName,
        backOdds,
        layOdds,
        runner: r,
      };
    });
  }, [runningData, odds]);

  // Check if user has open bets in this market (isHasProfitLoss in nice444)
  const isHasProfitLoss = useMemo(() => {
    return Array.isArray(filteredBets) && filteredBets.length > 0;
  }, [filteredBets]);

  // When bets change or clear, reset cashout state if no bets remain
  useEffect(() => {
    if (!isHasProfitLoss) {
      setIsActive(false);
      setCashoutValue(null);
      setCashOutAPIData(null);
    }
  }, [isHasProfitLoss]);

  // LIVE REAL-TIME RECALCULATION:
  // When isActive is true, updates IMMEDIATELY whenever odds / rates / runnersList change,
  // and keeps updating every 1000ms.
  useEffect(() => {
    if (!isActive || !isHasProfitLoss || runnersList.length !== 2) {
      setCashoutValue(null);
      setCashOutAPIData(null);
      return;
    }

    const runCalculation = () => {
      const pnlMap = calculatePnlMap(filteredBets, runnersList, isBookmaker);
      const result = isBookmaker
        ? cashOutOnIntervalBookmaker2(marketId, pnlMap, runnersList)
        : cashOutOnInterval(marketId, pnlMap, runnersList);

      if (!result || result.error) {
        if (result?.error) {

          toast.error(
            <ExposureToast
              type="error"
              subtitle={"Cash Out is not possible on this odds."}
            />
          );
        }
        setCashoutValue(null);
        setCashOutAPIData(null);
        setIsActive(false);
        return;
      }

      setCashoutValue(result.cashoutProfit);

      const targetRunner = runnersList.find(
        (r) => String(r.selectionId) === String(result.favoriteSelectionId)
      );
      const selectionName = targetRunner?.runnerName || "";

      setCashOutAPIData({
        marketId,
        selectionId: result.favoriteSelectionId,
        selection: selectionName,
        price: result.hedgePrice,
        oddsReq: result.hedgePrice,
        side: result.hedgeSide,
        type: result.hedgeSide === "LAY" ? "Lay" : "Back",
        stake: result.hedgeStake,
        sportsName: sportName,
        eventId,
        legueId,
        matchId: eventId,
        event,
        markettype: isBookmaker ? "Bookmaker" : "Match Odds",
        market,
        runners: runningData,
        placeTime: new Date().toISOString(),
        isCashout: true,
        betRate: true,
        min: resolvedMin,
        max: resolvedMax,
      });
    };

    // 1. Run immediately on props (rate/odds) change!
    runCalculation();

    // 2. Also run every 1000ms
    const timer = setInterval(runCalculation, 1000);
    return () => clearInterval(timer);
  }, [
    isActive,
    isHasProfitLoss,
    runnersList,
    filteredBets,
    isBookmaker,
    marketId,
    sportName,
    eventId,
    legueId,
    event,
    market,
    runningData,
    resolvedMin,
    resolvedMax,
  ]);

  // Nice444 restriction: only render on markets with strictly fewer than 3 runners (< 3)
  if (!runnersList || runnersList.length !== 2) {
    return null;
  }

  /**
   * Click to start Cash Out calculation and live rate tracking
   */
  const calculateCashOut = () => {
    setIsActive(true);
  };

  /**
   * Confirm Cash Out
   */
  const onCashOutConfirm = async () => {
    if (!cashOutAPIData || !cashOutAPIData.stake) {


      toast.error(
        <ExposureToast
          type="error"
          subtitle={"Cash Out not Possible on this Price"}
        />
      );


      return;
    }

    const requestedStake = Number(cashOutAPIData?.stake ?? 0);
    const minLimit = resolvedMin;
    const maxLimit = resolvedMax;

    if (requestedStake === 0) {
      setIsActive(false);
      setCashoutValue(null);
      setCashOutAPIData(null);
      const toastId = "cashout-info-1";
      if (!toast.isActive(toastId)) {
        toast.error(
          <ExposureToast
            type="error"
            subtitle={"Cash Out is not possible on this odds."}
          />
        );
      }
      return;
    }

    // Enforce market-specific stake limits before calling the bet API (pehle jaisa turant UI se return)
    if (requestedStake < minLimit || requestedStake > maxLimit) {
      toast.error(
        <ExposureToast
          type="error"
          subtitle={
            requestedStake < minLimit
              ? `Minimum bet limit is ${minLimit}`
              : `Maximum bet limit is ${maxLimit}`
          }
        />
      );
      setIsActive(false);
      setCashoutValue(null);
      setCashOutAPIData(null);
      return;
    }

    setCashoutLoader(true);

    try {
      const res = await handleBetSave(cashOutAPIData);

      if (res?.success) {
        setIsActive(false);
        setCashoutValue(null);
        setCashOutAPIData(null);

        toast.success(
          <ExposureToast
            type="success"
            subtitle="Matched Placebet Successfully."
          />
        );

        const nextBal =
          res?.userData?.availableBalance ?? res?.bet?.balanceAfterBet;
        const nextExp = res?.exposure ?? res?.bet?.exposureAfterBet;

        if (nextBal !== undefined && nextBal !== null) {
          dispatch(updateAvailableBalance(nextBal));
        }
        if (nextExp !== undefined && nextExp !== null) {
          dispatch(updateExposureBalance(nextExp));
        }
      } else {
        toast.error(res?.message || "Cashout bet could not be placed.");


      }
    } catch (err) {
      console.error("Cashout confirm error:", err);
      toast.error("Hey, looks like something went wrong.");
    } finally {
      setCashoutLoader(false);
    }
  };

  return (
    <>
      <style>{`
        .cashout-container {
          line-height: 18px;
          margin-left: 3px;
          vertical-align: middle;
          font-weight: 700;
          cursor: pointer;
          align-items: center;
          font-family: Tahoma, Helvetica, sans-serif;
          font-size: 11px;
        }
        .outer-div2 {
          position: relative;
          display: inline-block;
        }
        .empty-container {
          width: 107px;
          padding-top: 6px;
          z-index: 1;
          padding-bottom: 4.1px;
          display: inline-block;
          cursor: default;
        }
        .hasProfitLoss {
          background: #ccc;
          padding-left: 6px;
          padding-top: 4px;
          padding-bottom: 4.1px;
          border-radius: 5px;
          width: 100px;
          display: inline-block;
          transition: background 0.15s ease-in-out;
        }
        .hasProfitLoss:hover {
          background: #bfbfbf;
        }
        .cashout-label {
          margin-left: 5px;
          display: inline-flex;
          align-items: center;
          cursor: pointer;
          user-select: none;
        }
        .cashout-icon {
          width: 18px;
          height: 18px;
          border-radius: 2px;
          background-color: #FFB900;
          color: #000000;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-right: 4px;
          flex-shrink: 0;
        }
        .cash-circle-dot {
          width: 10px;
          height: 10px;
          background-color: #000000;
          border-radius: 50%;
          display: block;
        }
        .cash-out-txt {
          font-size: 11px;
          font-weight: 700;
          color: #000000;
          margin-left: 2px;
        }
        .plus-book {
          color: #228b22 !important;
          font-weight: 700 !important;
          font-size: 11px;
          margin-left: 2px;
        }
        .minus-book {
          color: #d0021b !important;
          font-weight: 700 !important;
          font-size: 11px;
          margin-left: 2px;
        }
      `}</style>

      <div className="cashout-container outer-div2">
        {/* ================= STATE 1: USER HAS BETS (ACTIVE CASHOUT) ================= */}
        {isHasProfitLoss ? (
          <div
            className={`cashout-container active ${marketId} hasProfitLoss`}
            style={{ position: "relative" }}
          >
            {/* STATE 1A: Before calculation (Click to Calculate) */}
            {!cashoutValue ? (
              <span
                className="cashout-label"
                onClick={calculateCashOut}
                title="Click to calculate Cash Out"
              >
                <span className="cashout-icon">
                  <span className="cash-circle-dot" />
                </span>
                <span className="cash-out-txt"> Cash Out </span>
              </span>
            ) : (
              /* STATE 1B: After calculation (Click to Confirm) */
              <span
                className="cashout-label"
                onClick={onCashOutConfirm}
                title="Click to confirm Cash Out"
              >
                <span className="cashout-icon">
                  <FaCheck style={{ color: "#000000", fontSize: "10px" }} />
                </span>
                <strong
                  className={
                    Number(cashoutValue) < 0
                      ? "minus-book"
                      : Number(cashoutValue) > 0
                        ? "plus-book"
                        : "cash-out-txt"
                  }
                >
                  {cashoutValue}
                </strong>
              </span>
            )}
          </div>
        ) : (
          /* ================= STATE 2: USER HAS NO BETS (STATIC BADGE) ================= */
          <div
            className="cashout-container empty-container"
            title="Cash Out available when bets are placed"
          >
            <span className="cashout-label" style={{ cursor: "default" }}>
              <span className="cashout-icon">
                <span className="cash-circle-dot" />
              </span>
              <span className="cash-out-txt"> Cash Out </span>
            </span>
          </div>
        )}
      </div>

      {cashoutLoader && <Loader />}
    </>
  );
};

export default CashOutAura;
