import { useState, useEffect, useCallback } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useLanguage } from "../../context/LanguageContext";
import {
  getUserData,
  getUserId,
  selectDomainID,
  selectUserAvailableBalance,
} from "../../../utils/helper/commonSelectors";
import {
  createAccount,
  getAllAccounts,
  deleteAccount,
  createwithdraw,
  fetchuserdata,
} from "../../../api/index";
import { setUserData } from "../../../redux/slices/userSlice";
import { toast } from "react-toastify";
import {
  FaChevronLeft,
  FaChevronRight,
  FaChevronDown,
  FaTimes,
  FaEye,
  FaEyeSlash,
  FaPlus,
  FaSyncAlt,
  FaUniversity,
  FaCreditCard,
  FaCheckCircle,
  FaTrash,
} from "react-icons/fa";

const withdrawalTabs = [
  {
    id: "Savings",
    label: "Savings",
    iconBg: "bg-[#0088ff]",
  },
  {
    id: "Current",
    label: "Current",
    iconBg: "bg-[#e91e63]",
  },
  {
    id: "UPI",
    label: "UPI",
    iconBg: "bg-[#f59e0b]",
  },
];

const WithdrawalPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const context = useOutletContext() || {};
  const { user, onRefreshBalance } = context;
  const { t } = useLanguage();

  const userData = useSelector(getUserData());
  const userId = useSelector(getUserId()) || user?._id || localStorage.getItem("userId") || "";
  const domainId = useSelector(selectDomainID());
  const admindomainId = useSelector(
    (state) => state?.site?.siteDetails?.admindomainName?._id,
  );
  const reduxAvailable = useSelector(selectUserAvailableBalance());
  const mainBalance = Number(reduxAvailable ?? userData?.availableBalance ?? user?.balance ?? 0);
  const exposure = Number(userData?.exposure ?? 0);
  const availableAmount = Math.max(0, mainBalance - exposure);

  const [activeTab, setActiveTab] = useState("Savings");
  const [amount, setAmount] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  // Linked accounts & transactions state (Aura API)
  const [accounts, setAccounts] = useState([]);
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);

  // Add Account form state (3 options: Savings, Current, UPI)
  const [formData, setFormData] = useState({
    accountType: "Savings",
    accountHolderName: "",
    accountNumber: "",
    ifscCode: "",
    withdrawPassword: "",
  });

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 2200);
  };

  const fetchAccounts = useCallback(async () => {
    if (!userId) return;
    try {
      const response = await getAllAccounts(userId);
      const data = response?.data?.data || response?.data || [];
      if (Array.isArray(data)) {
        setAccounts(data);
        const firstForTab = data.find((a) => a.accountType === activeTab) || data[0];
        if (firstForTab?._id) {
          setSelectedAccountId((prev) => prev || firstForTab._id);
        }
      } else {
        setAccounts([]);
      }
    } catch {
      setAccounts([]);
    }
  }, [userId, activeTab]);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  const handleRefreshBalance = async () => {
    setIsRefreshing(true);
    try {
      if (userId) {
        const res = await fetchuserdata(userId);
        if (res?.success && res?.data?.userdata) {
          dispatch(setUserData(res.data.userdata));
        }
      }
      if (onRefreshBalance) {
        await onRefreshBalance();
      }
      showToast(t("Balance refreshed!"));
    } catch {
      showToast(t("Balance refreshed!"));
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleOpenAddModal = () => {
    setFormData({
      accountType: activeTab,
      accountHolderName: "",
      accountNumber: "",
      ifscCode: "",
      withdrawPassword: "",
    });
    setShowAddModal(true);
  };

  const handleAddAccount = async (e) => {
    e.preventDefault();
    if (!formData.accountType) {
      toast.error("Please select account type");
      return;
    }
    if (!formData.accountHolderName.trim() || !formData.accountNumber.trim()) {
      toast.error("Please fill all required account details");
      return;
    }
    try {
      setLoading(true);
      const response = await createAccount({
        ...formData,
        mobileNo: userData?.mobile || "",
        domainId: domainId || "",
        userId,
      });
      if (response?.success === true) {
        setShowAddModal(false);
        setActiveTab(formData.accountType);
        toast.success(response?.data?.message || "Account created successfully");
        await fetchAccounts();
      } else {
        throw new Error(response?.data?.message || response?.message || "Failed to create account");
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to create account");
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveAccount = async (id, e) => {
    e?.stopPropagation();
    try {
      setLoading(true);
      const response = await deleteAccount(id);
      if (!response?.success) {
        toast.error(response?.data?.message || "Failed to delete account");
        return;
      }
      setAccounts((prev) => prev.filter((a) => a._id !== id));
      if (selectedAccountId === id) {
        setSelectedAccountId("");
      }
      toast.success("Account deleted successfully");
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to delete account");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitWithdrawal = async (e) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount <= 0) {
      toast.error("Please enter a valid withdrawal amount");
      return;
    }
    if (numAmount > availableAmount) {
      toast.error("Insufficient balance for withdrawal");
      return;
    }
    if (!password) {
      toast.error("Please enter your withdrawal password");
      return;
    }

    const filteredForTab = accounts.filter((a) => a.accountType === activeTab);
    const targetAccountId = selectedAccountId || filteredForTab[0]?._id || accounts[0]?._id;
    if (!targetAccountId) {
      toast.error("Please add/select an account first");
      handleOpenAddModal();
      return;
    }

    try {
      setLoading(true);
      const uuid = crypto.randomUUID();
      const response = await createwithdraw({
        UTR: uuid,
        accountId: targetAccountId,
        withdrawAmount: numAmount,
        userId,
        domainId: admindomainId || domainId || "",
        withdrawPassword: password,
      });
      if (response?.success === true) {
        toast.success(response?.data?.message || "Withdrawal request created successfully");
        setAmount("");
        setPassword("");
        await handleRefreshBalance();
      } else {
        throw new Error(response?.data?.message || response?.message || "Failed to create withdrawal");
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to create withdrawal");
    } finally {
      setLoading(false);
    }
  };

  const filteredAccounts = accounts.filter(
    (acc) => acc.accountType?.toLowerCase() === activeTab.toLowerCase(),
  );
  const isFormValid =
    parseFloat(amount) > 0 &&
    parseFloat(amount) <= availableAmount &&
    password.length >= 1 &&
    !loading;

  return (
    <div className="min-h-screen bg-white text-[#1e293b] pb-12 select-none">
      {/* 1. Header */}
      <header className="sticky top-0 z-30 bg-[#0047ba] text-white flex items-center justify-between px-4 h-12 shadow-sm">
        <button
          onClick={() => navigate(-1)}
          className="w-8 h-8 flex items-center justify-center -ml-1 text-white hover:opacity-80 active:scale-95 transition cursor-pointer"
          aria-label="Back"
        >
          <FaChevronLeft size={18} />
        </button>
        <h1 className="font-bold text-[17px] tracking-tight">{t("Withdrawal")}</h1>
        <button
          onClick={() => navigate("/withdrawal-record")}
          className="w-8 h-8 flex items-center justify-center text-white hover:opacity-80 active:scale-95 transition cursor-pointer"
          title="Withdrawal Records"
        >
          <svg viewBox="0 0 24 24" className="w-[21px] h-[21px] fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
            <rect x="8" y="2" width="8" height="4" rx="1" />
            <path d="M9 11h6" />
            <circle cx="12" cy="16" r="3.2" fill="#0047ba" stroke="white" strokeWidth="1.5" />
            <path d="M12 14.5v3M10.8 16.3l1.2 1.2 1.2-1.2" stroke="white" strokeWidth="1.5" />
          </svg>
        </button>
      </header>

      {/* 2. Withdrawal Method Tabs (3 Options: Savings, Current, UPI) */}
      <div className="border-b border-gray-100 px-3 flex items-center justify-between overflow-x-auto npr-no-scrollbar">
        <div className="flex items-center gap-6">
          {withdrawalTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2.5 flex items-center gap-2 relative transition cursor-pointer ${
                  isActive ? "text-[#e53935]" : "text-[#475569] hover:text-[#1e293b]"
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-white shrink-0 shadow-2xs ${tab.iconBg}`}
                >
                  {tab.id === "Savings" ? (
                    <FaCreditCard size={13} />
                  ) : tab.id === "Current" ? (
                    <FaUniversity size={13} />
                  ) : (
                    <span className="font-bold text-[10px] tracking-tighter">UPI</span>
                  )}
                </div>

                <span className={`text-[13px] leading-tight text-left ${isActive ? "font-bold" : "font-semibold"}`}>
                  {t(tab.label)}
                </span>

                {isActive && (
                  <div className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#e53935] rounded-full" />
                )}
              </button>
            );
          })}
        </div>

        <div className="text-[#0088ff] pl-2 font-bold flex items-center text-sm cursor-pointer">
          <FaChevronRight size={11} className="-mr-1.5" />
          <FaChevronRight size={11} />
        </div>
      </div>

      {/* 3. Linked Accounts Section */}
      <div className="p-4 relative">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[#475569] font-bold text-[14px]">
            {`${activeTab} Accounts (${filteredAccounts.length})`}
          </span>
        </div>

        {filteredAccounts.length > 0 ? (
          <div className="space-y-2.5 my-3">
            {filteredAccounts.map((acc) => {
              const isSelected = selectedAccountId === acc._id || (!selectedAccountId && filteredAccounts[0]?._id === acc._id);
              return (
                <div
                  key={acc._id}
                  onClick={() => setSelectedAccountId(acc._id)}
                  className={`bg-gradient-to-r from-[#1e3c72] to-[#2a5298] text-white rounded-[14px] p-4 shadow-sm relative overflow-hidden cursor-pointer border-2 transition ${
                    isSelected ? "border-[#ffaa00]" : "border-transparent"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-extrabold text-sm">{acc.accountType}</span>
                    <div className="flex items-center gap-2">
                      {isSelected && (
                        <span className="text-[10px] bg-emerald-500/90 px-2 py-0.5 rounded-full font-bold">
                          Selected
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => handleRemoveAccount(acc._id, e)}
                        className="text-white/80 hover:text-red-300 p-1 transition"
                        title="Delete Account"
                      >
                        <FaTrash size={12} />
                      </button>
                    </div>
                  </div>
                  <div className="text-base font-mono tracking-wider my-1">
                    {acc.accountNumber}
                  </div>
                  <div className="flex justify-between items-center text-xs text-white/85 mt-2">
                    <span>{acc.accountHolderName}</span>
                    {acc.ifscCode && <span>IFSC: {acc.ifscCode}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center my-2">
            <div className="w-[260px] h-[150px] flex items-center justify-center">
              <img
                src="/npr/withdrawal/bank_card_empty.png"
                alt="No bank account linked yet"
                className="w-full h-full object-contain pointer-events-none"
              />
            </div>
            <p className="text-[#94a3b8] text-[13.5px] font-medium text-center mt-1">
              {t("No bank account linked yet")}
            </p>
          </div>
        )}

        {/* Floating Red Plus Button */}
        <button
          onClick={handleOpenAddModal}
          className="absolute -bottom-5 right-4 w-11 h-11 rounded-full bg-[#ff0000] hover:bg-[#e60000] text-white flex items-center justify-center shadow-lg active:scale-90 transition z-10 cursor-pointer"
          title="Add Account"
        >
          <FaPlus size={18} />
        </button>
      </div>

      <div className="border-b border-gray-100 my-2" />

      {/* 4. Withdrawal Information & Balances */}
      <div className="px-4 py-2 space-y-1 text-[12px] text-[#94a3b8]">
        <p>{t("Withdrawal time: 24 hours")}</p>
        <p>{t("Daily withdrawal 2 (Times), Remaining withdrawal 2 (Times)")}</p>
        <p className="text-[#0f172a] font-bold text-[13px] pt-0.5">
          {t("Main Wallet")} : Rs {mainBalance.toFixed(2)}
        </p>
        <p className="text-[#0f172a] font-bold text-[13px]">
          {t("Available Amount")} : Rs {availableAmount.toFixed(2)}
        </p>

        {/* Refresh Balance Button */}
        <div className="pt-2">
          <button
            type="button"
            onClick={handleRefreshBalance}
            className="bg-[#dbeafe] hover:bg-[#bfdbfe] text-[#1d4ed8] px-4 py-1.5 rounded-full inline-flex items-center gap-2 text-xs font-bold transition active:scale-95 shadow-2xs cursor-pointer"
          >
            <div className={`w-5 h-5 rounded-full bg-[#1d4ed8] text-white flex items-center justify-center ${isRefreshing ? "animate-spin" : ""}`}>
              <FaSyncAlt size={10} />
            </div>
            <span>{t("Refresh Balance")}</span>
          </button>
        </div>
      </div>

      {/* 5. Withdrawal Form */}
      <form onSubmit={handleSubmitWithdrawal} className="px-4 pt-3 relative">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-[#1e293b] font-bold text-sm">
            {t("Withdrawal Amount:")}
          </h2>
          {amount && (
            <button
              type="button"
              onClick={() => setAmount("")}
              className="text-gray-400 hover:text-gray-600 transition"
            >
              <FaTimes size={13} />
            </button>
          )}
        </div>

        {/* Amount Input */}
        <div className="relative">
          <div className="border border-gray-300 rounded-[10px] px-3.5 py-3 flex items-center bg-white focus-within:border-[#0047ba] transition">
            <span className="font-bold text-sm text-[#1e293b] w-20 shrink-0">
              {t("Amount")}
            </span>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter withdrawal amount"
              className="w-full text-sm font-semibold text-gray-800 placeholder-gray-400 focus:outline-hidden"
            />
            {amount && (
              <button
                type="button"
                onClick={() => setAmount("")}
                className="w-5 h-5 rounded-full bg-gray-400 text-white flex items-center justify-center text-xs shrink-0 hover:bg-gray-500"
              >
                <FaTimes size={10} />
              </button>
            )}
          </div>

          <div
            onClick={() => showToast("Lucky Spin available with deposit!")}
            className="absolute -right-2 -top-2 w-[46px] h-[46px] cursor-pointer hover:scale-105 active:scale-95 transition z-10"
            title="Free Spin Wheel"
          >
            <img
              src="/npr/withdrawal/wheel_roulette.png"
              alt="Roulette Wheel"
              className="w-full h-full object-contain pointer-events-none drop-shadow-md"
            />
          </div>
        </div>

        {/* Password Input */}
        <div className="relative mt-3">
          <div className="border border-gray-300 rounded-[10px] px-3.5 py-3 flex items-center bg-white focus-within:border-[#0047ba] transition">
            <span className="font-bold text-sm text-[#1e293b] w-20 shrink-0">
              {t("Password")}
            </span>
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full text-sm font-semibold text-gray-800 placeholder-gray-400 focus:outline-hidden"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-gray-400 hover:text-gray-600 transition shrink-0 p-1 cursor-pointer"
            >
              {showPassword ? <FaEye size={16} /> : <FaEyeSlash size={16} />}
            </button>
          </div>

          <div className="absolute -right-1.5 -bottom-2 w-6 h-6 rounded-full bg-[#ff6b00] text-white flex items-center justify-center shadow-md pointer-events-none">
            <FaChevronDown size={11} />
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={!isFormValid}
          className={`w-full h-12 rounded-[10px] font-bold text-base mt-6 flex items-center justify-center transition shadow-sm ${
            isFormValid
              ? "bg-[#0047ba] hover:bg-[#003da5] text-white cursor-pointer active:scale-[0.99]"
              : "bg-[#d1d5db] text-white cursor-not-allowed"
          }`}
        >
          {loading ? "Processing..." : t("Submit")}
        </button>
      </form>

      {/* 6. Modal: Add Account (3 Options: Savings, Current, UPI) */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden border border-gray-100 animate-scale-up">
            <div className="bg-[#0047ba] px-4 py-3 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FaUniversity size={16} />
                <h3 className="font-bold text-sm">Add Account</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center text-white hover:bg-white/30"
              >
                <FaTimes size={12} />
              </button>
            </div>

            <form onSubmit={handleAddAccount} className="p-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Account Type
                </label>
                <select
                  value={formData.accountType}
                  onChange={(e) => setFormData({ ...formData, accountType: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-gray-300 text-xs font-semibold focus:outline-hidden focus:border-[#0047ba]"
                  required
                >
                  <option value="">---Select Account Type---</option>
                  <option value="Savings">Savings</option>
                  <option value="Current">Current</option>
                  <option value="UPI">UPI</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Enter Name
                </label>
                <input
                  type="text"
                  value={formData.accountHolderName}
                  onChange={(e) => setFormData({ ...formData, accountHolderName: e.target.value })}
                  placeholder="Enter Name"
                  className="w-full h-10 px-3 rounded-lg border border-gray-300 text-xs font-semibold focus:outline-hidden focus:border-[#0047ba]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {formData.accountType === "UPI" ? "Enter UPI ID" : "Enter Account Number"}
                </label>
                <input
                  type="text"
                  value={formData.accountNumber}
                  onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })}
                  placeholder={formData.accountType === "UPI" ? "Enter UPI ID" : "Enter Account Number"}
                  className="w-full h-10 px-3 rounded-lg border border-gray-300 text-xs font-semibold focus:outline-hidden focus:border-[#0047ba]"
                  required
                />
              </div>

              {formData.accountType !== "UPI" && (
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Enter IFSC Code
                  </label>
                  <input
                    type="text"
                    value={formData.ifscCode}
                    onChange={(e) => setFormData({ ...formData, ifscCode: e.target.value })}
                    placeholder="Enter IFSC Code"
                    className="w-full h-10 px-3 rounded-lg border border-gray-300 text-xs font-semibold focus:outline-hidden focus:border-[#0047ba]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Enter Password
                </label>
                <input
                  type="password"
                  value={formData.withdrawPassword}
                  onChange={(e) => setFormData({ ...formData, withdrawPassword: e.target.value })}
                  placeholder="Enter Password"
                  className="w-full h-10 px-3 rounded-lg border border-gray-300 text-xs font-semibold focus:outline-hidden focus:border-[#0047ba]"
                  required
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-10 bg-[#0047ba] hover:bg-[#003da5] text-white font-bold text-xs rounded-lg transition shadow-sm active:scale-98 disabled:opacity-50"
                >
                  {loading ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-gray-900/90 text-white text-xs font-bold px-4 py-2 rounded-full shadow-lg z-50 animate-bounce flex items-center gap-1.5">
          <FaCheckCircle className="text-emerald-400" size={13} />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};

export default WithdrawalPage;
