import { useNavigate, useOutletContext } from "react-router-dom";
import { toast } from "react-toastify";
import GameSection from "../../components/GameSection";
import JackpotSection from "../../components/JackpotSection";

const CasinoPage = () => {
  const navigate = useNavigate();
  const { user, onOpenLogin } = useOutletContext() || {};

  const handleSelectGame = (game) => {
    if (!user) {
      if (onOpenLogin) onOpenLogin();
      return;
    }
    if (game?.launchPath) {
      navigate(game.launchPath);
      return;
    }
    toast.info(`Launching ${game.title || game.name} (${game.provider || "Casino"})...`);
  };

  return (
    <div className="flex flex-col w-full p-2">
      <div className="bg-gradient-to-r from-[#003da5] via-[#103d96] to-[#003da5] text-white p-3 rounded-xl mb-3 shadow-sm">
        <h2 className="text-base font-extrabold uppercase">Live Casino & Slot Games</h2>
        <p className="text-[11px] text-blue-100">Diamond Live Casino, Universe Vimaan, Balloon, Virtual Casino & Evolution</p>
      </div>
      <JackpotSection />
      <GameSection initialCategory="live" onSelectGame={handleSelectGame} />
    </div>
  );
};

export default CasinoPage;
