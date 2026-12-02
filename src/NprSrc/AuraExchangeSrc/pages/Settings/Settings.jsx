import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { IoSettingsSharp } from "react-icons/io5";
import { IoMdClose } from "react-icons/io";
import { FaPencilAlt } from "react-icons/fa";
import { toast } from "react-toastify";

const DEFAULT_STAKES = [
  { id: 1, buttonValue: "1000", newValue: "1000" },
  { id: 2, buttonValue: "10000", newValue: "10000" },
  { id: 3, buttonValue: "30000", newValue: "30000" },
  { id: 4, buttonValue: "50000", newValue: "50000" },
  { id: 5, buttonValue: "100000", newValue: "100000" },
  { id: 6, buttonValue: "150000", newValue: "150000" },
  { id: 7, buttonValue: "300000", newValue: "300000" },
  { id: 8, buttonValue: "500000", newValue: "500000" },
];

const ToggleSwitch = ({ checked, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex items-center w-[48px] h-[30px] rounded-[6px] transition-colors cursor-pointer shrink-0 ${
      checked ? "bg-[#60a828]" : "bg-[#97a7b3]"
    }`}
  >
    <span
      className={`inline-block w-[16px] h-[24px] rounded-[4px] bg-white shadow transition-transform ${
        checked ? "translate-x-[29px]" : "translate-x-[3px]"
      }`}
    >
      <span className="block w-[4px] h-[4px] rounded-full bg-gray-400 mx-auto mt-[10px]" />
    </span>
  </button>
);

export default function SettingsPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [isEditingStakes, setIsEditingStakes] = useState(false);

  const [defaultStake, setDefaultStake] = useState(
    () => localStorage.getItem("defaultStake") || ""
  );

  const [stakes, setStakes] = useState(() => {
    try {
      const saved = localStorage.getItem("stakes");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((s, idx) => ({
            id: s.id ?? idx + 1,
            buttonValue: String(s.buttonValue ?? s.newValue ?? ""),
            newValue: String(s.newValue ?? s.buttonValue ?? ""),
          }));
        }
      }
    } catch {
      // ignore parse errors
    }
    return DEFAULT_STAKES;
  });

  const [selectedStakeIds, setSelectedStakeIds] = useState(() => {
    try {
      const saved = localStorage.getItem("selectedStakeIds");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [1, 2, 3, 4, 5, 6];
  });

  const [highlightOddsChange, setHighlightOddsChange] = useState(
    () => localStorage.getItem("highlightOddsChange") !== "false"
  );
  const [acceptAnyOddsFancy, setAcceptAnyOddsFancy] = useState(
    () => localStorage.getItem("acceptAnyOddsFancy") !== "false"
  );
  const [acceptAnyOddsSportsbook, setAcceptAnyOddsSportsbook] = useState(
    () => localStorage.getItem("acceptAnyOddsSportsbook") !== "false"
  );
  const [winCommission, setWinCommission] = useState(
    () => localStorage.getItem("winForecastCommission") === "true"
  );

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleStakeInputChange = (id, value) => {
    const clean = value.replace(/[^0-9]/g, "");
    setStakes((prev) =>
      prev.map((s) => (s.id === id ? { ...s, newValue: clean } : s))
    );
  };

  const toggleQuickStake = (id, value) => {
    setSelectedStakeIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    if (!defaultStake) {
      setDefaultStake(String(value));
    }
  };

  const handleSave = () => {
    setLoading(true);
    try {
      const updatedStakes = stakes.map((s) => ({
        ...s,
        buttonValue: s.newValue || s.buttonValue || "100",
        newValue: s.newValue || s.buttonValue || "100",
      }));
      setStakes(updatedStakes);
      localStorage.setItem("stakes", JSON.stringify(updatedStakes));
      localStorage.setItem("defaultStake", defaultStake);
      localStorage.setItem("selectedStakeIds", JSON.stringify(selectedStakeIds));
      localStorage.setItem("highlightOddsChange", String(highlightOddsChange));
      localStorage.setItem("acceptAnyOddsFancy", String(acceptAnyOddsFancy));
      localStorage.setItem("acceptAnyOddsSportsbook", String(acceptAnyOddsSportsbook));
      localStorage.setItem("winForecastCommission", String(winCommission));

      toast.success("Settings saved successfully!");
      navigate(-1);
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#ededed] text-[#1e293b] flex flex-col select-none">
      {/* 1. Golden Yellow Top Header */}
      <div
        className="w-full h-[46px] flex items-center justify-between pl-3 shrink-0"
        style={{
          background: "linear-gradient(180deg, #FFCA28 0%, #F7A600 100%)",
        }}
      >
        <div className="flex items-center gap-2">
          <IoSettingsSharp size={19} className="text-black" />
          <h1 className="font-bold text-[16px] text-black">Setting</h1>
        </div>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="border-l border-black/15 h-[46px] w-[46px] flex items-center justify-center cursor-pointer hover:bg-black/5 transition"
          aria-label="Close Settings"
        >
          <IoMdClose className="text-[22px] text-black" />
        </button>
      </div>

      {/* 2. Stake Section */}
      <div
        className="px-3 py-1.5 text-white font-bold text-[13.5px]"
        style={{
          background: "linear-gradient(180deg, #2E4B5E 0%, #243A48 100%)",
        }}
      >
        Stake
      </div>

      <div className="bg-white px-3 py-3 border-b border-gray-200 flex items-center gap-3">
        <label className="text-[14px] text-[#334155] font-medium whitespace-nowrap">
          Default stake
        </label>
        <input
          type="number"
          value={defaultStake}
          onChange={(e) => setDefaultStake(e.target.value)}
          className="w-[140px] h-[36px] px-3 rounded-[5px] border border-[#cbd5e1] text-[14px] font-semibold text-black focus:outline-none focus:border-[#2E4B5E]"
        />
      </div>

      <div className="bg-white px-3 py-3 border-b border-gray-200 space-y-3">
        <p className="text-[14px] text-[#334155] font-medium">Quick Stakes</p>

        <div className="grid grid-cols-4 gap-2">
          {stakes.map((stake) => {
            const isSelected = selectedStakeIds.includes(stake.id);
            return isEditingStakes ? (
              <input
                key={stake.id}
                type="text"
                inputMode="numeric"
                value={stake.newValue}
                onChange={(e) => handleStakeInputChange(stake.id, e.target.value)}
                className="h-[34px] rounded-[5px] border border-[#0284c7] bg-white text-center text-[13px] font-bold text-black focus:outline-none"
              />
            ) : (
              <button
                key={stake.id}
                type="button"
                onClick={() => toggleQuickStake(stake.id, stake.buttonValue)}
                className={`h-[34px] rounded-[5px] text-[13px] font-bold transition cursor-pointer ${
                  isSelected
                    ? "bg-gradient-to-b from-[#FFDE59] to-[#F7B500] border border-[#c68a00] text-black shadow-2xs"
                    : "bg-white border border-[#cbd5e1] text-black hover:bg-gray-50"
                }`}
              >
                {stake.newValue || stake.buttonValue}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setIsEditingStakes((prev) => !prev)}
          className="w-full h-[38px] rounded-[6px] bg-[#f1f5f9] hover:bg-[#e2e8f0] border border-[#cbd5e1] text-[#0f172a] font-bold text-[14px] flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <span>{isEditingStakes ? "Done Editing" : "Edit Stakes"}</span>
          <FaPencilAlt size={13} />
        </button>
      </div>

      {/* 3. Odds Section */}
      <div
        className="px-3 py-1.5 text-white font-bold text-[13.5px]"
        style={{
          background: "linear-gradient(180deg, #2E4B5E 0%, #243A48 100%)",
        }}
      >
        Odds
      </div>
      <div className="bg-white px-3 py-3 border-b border-gray-200 flex items-center justify-between">
        <span className="text-[14px] text-[#334155] font-medium">
          Highlight when odds change
        </span>
        <ToggleSwitch
          checked={highlightOddsChange}
          onChange={setHighlightOddsChange}
        />
      </div>

      {/* 4. FancyBet/BookMaker Section */}
      <div
        className="px-3 py-1.5 text-white font-bold text-[13.5px]"
        style={{
          background: "linear-gradient(180deg, #2E4B5E 0%, #243A48 100%)",
        }}
      >
        FancyBet/BookMaker
      </div>
      <div className="bg-white px-3 py-3 border-b border-gray-200 flex items-center justify-between">
        <span className="text-[14px] text-[#334155] font-medium">
          Accept Any Odds
        </span>
        <ToggleSwitch
          checked={acceptAnyOddsFancy}
          onChange={setAcceptAnyOddsFancy}
        />
      </div>

      {/* 5. SportsBook Section */}
      <div
        className="px-3 py-1.5 text-white font-bold text-[13.5px]"
        style={{
          background: "linear-gradient(180deg, #2E4B5E 0%, #243A48 100%)",
        }}
      >
        SportsBook
      </div>
      <div className="bg-white px-3 py-3 border-b border-gray-200 flex items-center justify-between">
        <span className="text-[14px] text-[#334155] font-medium">
          Accept Any Odds
        </span>
        <ToggleSwitch
          checked={acceptAnyOddsSportsbook}
          onChange={setAcceptAnyOddsSportsbook}
        />
      </div>

      {/* 6. Win Selection forecast Section */}
      <div
        className="px-3 py-1.5 text-white font-bold text-[13.5px]"
        style={{
          background: "linear-gradient(180deg, #2E4B5E 0%, #243A48 100%)",
        }}
      >
        Win Selection forecast
      </div>
      <div className="bg-white px-3 py-3 border-b border-gray-200 flex items-center justify-between">
        <span className="text-[14px] text-[#334155] font-medium">
          With Commission
        </span>
        <ToggleSwitch checked={winCommission} onChange={setWinCommission} />
      </div>

      {/* 7. Bottom Cancel & Save Buttons */}
      <div className="px-3 py-4 grid grid-cols-2 gap-3 mt-auto bg-[#ededed]">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="h-[42px] rounded-[6px] bg-white hover:bg-gray-50 border border-[#cbd5e1] text-black font-bold text-[15px] transition cursor-pointer shadow-2xs"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={loading}
          className="h-[42px] rounded-[6px] text-black font-bold text-[15px] transition cursor-pointer shadow-2xs disabled:opacity-60"
          style={{
            background: "linear-gradient(180deg, #FFCA28 0%, #F7A600 100%)",
          }}
        >
          {loading ? "Saving..." : "Save"}
        </button>
      </div>
    </div>
  );
}
