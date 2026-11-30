import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useSelector } from "react-redux";
import PropTypes from "prop-types";
import { FaChevronLeft, FaRegCalendarAlt } from "react-icons/fa";
import { getUserData, getUserId } from "../../../utils/helper/commonSelectors";
import { getPaymentsByUserId, getwithdrawals } from "../../../api/index";
import { useLanguage } from "../../context/LanguageContext";

const DATE_TABS = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "7days", label: "7-days" },
];

const formatShortDate = (d) => {
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${mm}/${dd}`;
};

const getDateBounds = (tab) => {
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

  if (tab === "yesterday") {
    start.setDate(start.getDate() - 1);
    end.setDate(end.getDate() - 1);
  } else if (tab === "7days") {
    start.setDate(start.getDate() - 6);
  }

  return {
    start,
    end,
    rangeLabel: `${formatShortDate(start)}- ${formatShortDate(end)}`,
  };
};

const DepositWithdrawalRecordPage = ({ mode = "deposit" }) => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const context = useOutletContext() || {};
  const { user } = context;

  const userData = useSelector(getUserData());
  const userId =
    useSelector(getUserId()) ||
    user?._id ||
    userData?._id ||
    localStorage.getItem("userId") ||
    "";

  const [dateTab, setDateTab] = useState("today");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);

  const isDeposit = mode === "deposit";
  const pageTitle = isDeposit ? t("Deposit Record") : t("Withdrawal Record");

  const { start, end, rangeLabel } = useMemo(() => getDateBounds(dateTab), [dateTab]);

  const fetchRecords = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const response = isDeposit
        ? await getPaymentsByUserId(userId)
        : await getwithdrawals(userId);
      const list = response?.data?.data || response?.data || [];
      setRecords(Array.isArray(list) ? list : []);
    } catch {
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [userId, isDeposit]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const typeOptions = useMemo(() => {
    const set = new Set();
    records.forEach((item) => {
      const typeVal = isDeposit
        ? item.paymentMethod || item.method || item.type
        : item.accountType || item.accountId?.accountType || item.method || item.type;
      if (typeVal) set.add(String(typeVal));
    });
    return Array.from(set);
  }, [records, isDeposit]);

  const filteredRecords = useMemo(() => {
    return records.filter((item) => {
      // Date range filter
      if (item.createdAt) {
        const created = new Date(item.createdAt);
        if (!isNaN(created.getTime())) {
          if (created < start || created > end) return false;
        }
      }

      // Status filter
      if (statusFilter !== "All") {
        const st = String(item.status || "Pending").toLowerCase();
        if (st !== statusFilter.toLowerCase()) return false;
      }

      // Type filter
      if (typeFilter !== "All") {
        const itemType = String(
          isDeposit
            ? item.paymentMethod || item.method || item.type || ""
            : item.accountType || item.accountId?.accountType || item.method || item.type || "",
        ).toLowerCase();
        if (itemType !== typeFilter.toLowerCase()) return false;
      }

      return true;
    });
  }, [records, start, end, statusFilter, typeFilter, isDeposit]);

  const getStatusBadgeStyle = (status) => {
    const s = String(status || "Pending").toLowerCase();
    if (s === "approved" || s === "success" || s === "completed") {
      return "bg-emerald-100 text-emerald-700";
    }
    if (s === "rejected" || s === "failed" || s === "cancelled") {
      return "bg-red-100 text-red-700";
    }
    return "bg-amber-100 text-amber-700";
  };

  return (
    <div className="min-h-screen bg-white text-[#1e293b] flex flex-col select-none pb-10">
      {/* 1. Header */}
      <header className="sticky top-0 z-30 bg-gradient-to-b from-[#006aff] via-[#0047ba] to-[#002f87] text-white flex items-center justify-between px-3.5 h-12 shadow-sm">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="w-8 h-8 flex items-center justify-center -ml-1 text-white hover:opacity-80 active:scale-95 transition cursor-pointer"
          aria-label="Back"
        >
          <FaChevronLeft size={18} />
        </button>

        <h1 className="font-semibold text-[17px] tracking-tight">{pageTitle}</h1>

        <button
          type="button"
          onClick={fetchRecords}
          className="w-8 h-8 flex items-center justify-center text-white hover:opacity-80 active:scale-95 transition cursor-pointer"
          title="Refresh Records"
        >
          <svg
            viewBox="0 0 24 24"
            className="w-[21px] h-[21px] fill-none stroke-current"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
            <rect x="8" y="2" width="8" height="4" rx="1" />
            <path d="M9 11h6" />
            <circle cx="15.5" cy="17" r="3.5" fill="#0047ba" stroke="white" strokeWidth="1.5" />
            <path d="M15.5 15.5v3M14.3 17.3l1.2 1.2 1.2-1.2" stroke="white" strokeWidth="1.5" />
          </svg>
        </button>
      </header>

      {/* 2. Date Tabs (Today / Yesterday / 7-days) */}
      <div className="bg-white border-b border-gray-200 flex items-center">
        {DATE_TABS.map((tab) => {
          const isActive = dateTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setDateTab(tab.id)}
              className={`flex-1 py-3 text-[15px] font-medium relative transition cursor-pointer ${
                isActive ? "text-[#1d9bf0]" : "text-[#1e293b] hover:text-[#1d9bf0]"
              }`}
            >
              {t(tab.label)}
              {isActive && (
                <div className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#1d9bf0]" />
              )}
            </button>
          );
        })}
      </div>

      {/* 3. Filter Pills Row */}
      <div className="bg-[#f4f6f9] px-3 py-2 flex items-center gap-2.5 border-b border-gray-200 overflow-x-auto npr-no-scrollbar">
        {/* Status Dropdown Pill */}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-[#5ba8ff] rounded-[6px] h-8 px-2.5 bg-white text-[#1d9bf0] text-[13px] font-medium cursor-pointer focus:outline-none shrink-0"
        >
          <option value="All">All</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
        </select>

        {/* Types Dropdown Pill */}
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="border border-[#5ba8ff] rounded-[6px] h-8 px-2.5 bg-white text-[#1d9bf0] text-[13px] font-medium cursor-pointer focus:outline-none shrink-0"
        >
          <option value="All">Types</option>
          {typeOptions.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>

        {/* Date Range Pill */}
        <div className="border border-[#5ba8ff] rounded-[6px] h-8 px-2.5 flex items-center gap-1.5 bg-white text-[#1d9bf0] text-[13px] font-medium shrink-0 ml-auto">
          <FaRegCalendarAlt size={13} className="shrink-0" />
          <span className="whitespace-nowrap">{rangeLabel}</span>
        </div>
      </div>

      {/* 4. Records Content or Empty State */}
      {loading ? (
        <div className="flex-1 flex items-center justify-center py-24">
          <div className="w-9 h-9 border-4 border-[#1d9bf0] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center pt-20 pb-10 px-4">
          <svg
            viewBox="0 0 180 150"
            className="w-[180px] h-[150px] text-[#1d9bf0]"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* Decorative stars/dots */}
            <circle cx="115" cy="24" r="3" fill="currentColor" stroke="none" />
            <circle cx="38" cy="48" r="2.5" fill="currentColor" stroke="none" />
            <circle cx="136" cy="70" r="2.5" fill="currentColor" stroke="none" />
            <path d="M62 18v8M58 22h8" strokeWidth="1.8" />
            <path d="M32 70v6M29 73h6" strokeWidth="1.6" />
            <path d="M138 56v6M135 59h6" strokeWidth="1.6" />
            {/* Paper airplane */}
            <path d="M128 36l-36 16 14 7 22-23z" fill="currentColor" stroke="currentColor" />
            <path d="M128 36l-10 28-12-5" fill="currentColor" stroke="currentColor" />
            {/* Dashed flight trail */}
            <path
              d="M98 63c-14 6-18 18-6 22 10 3 10-8 2-6-9 2-15 16-14 26"
              strokeDasharray="4 5"
              strokeWidth="1.8"
            />
            {/* Open tray box */}
            <path d="M52 100h76l8 16H44l8-16z" />
            <path d="M44 116v22a3 3 0 0 0 3 3h86a3 3 0 0 0 3-3v-22" />
            <path d="M44 116h34a12 12 0 0 0 24 0h34" />
          </svg>
          <p className="text-[#1d9bf0] text-[24px] font-medium mt-2">
            {t("No data")}
          </p>
        </div>
      ) : (
        <div className="p-3 space-y-2.5">
          {filteredRecords.map((tx, idx) => {
            const amount = isDeposit
              ? tx.amount ?? tx.depositAmount ?? 0
              : tx.withdrawAmount ?? tx.amount ?? 0;
            const label = isDeposit
              ? tx.paymentMethod || tx.method || "Deposit"
              : tx.accountType || tx.accountId?.accountType || "Withdraw";
            const ref = tx.UTR || tx.utr || tx.transactionId || tx._id || "";

            return (
              <div
                key={tx._id || idx}
                className="border border-gray-200 rounded-xl p-3.5 bg-white shadow-2xs space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[15px] text-[#0f172a]">
                      Rs {Number(amount).toLocaleString()}
                    </span>
                    <span className="text-[11px] bg-blue-50 text-[#0047ba] px-2 py-0.5 rounded font-semibold">
                      {label}
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${getStatusBadgeStyle(
                      tx.status,
                    )}`}
                  >
                    {tx.status || "Pending"}
                  </span>
                </div>

                {ref && (
                  <div className="text-[11px] text-gray-500 truncate">
                    Ref: {ref}
                  </div>
                )}

                <div className="text-[11px] text-gray-400">
                  {tx.createdAt ? new Date(tx.createdAt).toLocaleString() : ""}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

DepositWithdrawalRecordPage.propTypes = {
  mode: PropTypes.oneOf(["deposit", "withdrawal"]),
};

export default DepositWithdrawalRecordPage;
