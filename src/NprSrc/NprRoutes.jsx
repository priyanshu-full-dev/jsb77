import { createBrowserRouter } from "react-router-dom";
import AppLayout from "./components/AppLayout";
import Home from "./pages/Home/Home";
import SportsPage from "./pages/Sports/SportsPage";
import CasinoPage from "./pages/Casino/CasinoPage";
import PromotionPage from "./pages/Promotion/PromotionPage";
import MembersPage from "./pages/Members/MembersPage";
import DepositPage from "./pages/Deposit/DepositPage";
import InvitePage from "./pages/Invite/InvitePage";
import WithdrawalPage from "./pages/Withdrawal/WithdrawalPage";
import BetHistoryPage from "./pages/Records/BetHistoryPage";
import DepositWithdrawalRecordPage from "./pages/Records/DepositWithdrawalRecordPage";
import LoginPage from "./pages/Auth/LoginPage";

// AuraExchange Imports (inside NprSrc)
import AuraHome from "./AuraExchangeSrc/pages/Home";
import CricketMatchesList from "./AuraExchangeSrc/pages/Sports/Cricket";
import TennisMatchesList from "./AuraExchangeSrc/pages/Sports/Tennis";
import SoccerMatchesList from "./AuraExchangeSrc/pages/Sports/Soccer";
import Inplay from "./AuraExchangeSrc/pages/Inplay";
import QuickLinks from "./AuraExchangeSrc/pages/QuickLinks";
import MultiMarkets from "./AuraExchangeSrc/pages/Account/MultiMarkets";
import BetHistory from "./AuraExchangeSrc/pages/Account/BetHistory";
import ProfitLoss from "./AuraExchangeSrc/pages/Account/ProfitLoss";
import AccountStatement from "./AuraExchangeSrc/pages/Account/account-statement";
import PasswordChangeHistory from "./AuraExchangeSrc/pages/Account/PasswordChangeHistory";
import ActiveLogs from "./AuraExchangeSrc/pages/Account/ActiveLogs";
import Profile from "./AuraExchangeSrc/pages/Account/Profile";
import RollingCommission from "./AuraExchangeSrc/pages/Account/rolling-commission";
import UserSingleBet from "./AuraExchangeSrc/pages/Account/UserSingleBet";
import Account from "./AuraExchangeSrc/pages/Account";
import OpenBetsPage from "./AuraExchangeSrc/pages/Account/OpenBetsPage";
import SettingsPage from "./AuraExchangeSrc/pages/Settings/Settings";
import AuraWithdraw from "./AuraExchangeSrc/pages/Withdraw/Withdraw";
import LayoutFullPage from "./AuraExchangeSrc/components/LayoutFullPage";
import CTSfullMarket from "./AuraExchangeSrc/pages/FullMarket/CTSfullMarket";
import SportsTv from "../CommonComponents/SportsTv";
import ProtectedRoute from "../CommonComponents/ProtectedRoute";
import DiamondCasino from "../CommonComponents/DiamondCasino";
import CasinoHomeNav from "./AuraExchangeSrc/components/CasinoHome/CasinoHomeNav";
import VirtualCasino from "./AuraExchangeSrc/pages/VirtualCasino";
import VirtualCasinoPlayer from "./AuraExchangeSrc/pages/VirtualCasinoPlayer";
import CasinoLobby from "./AuraExchangeSrc/pages/CasinoLobby";
import SlotLobby from "./AuraExchangeSrc/pages/SlotLobby";
import Vimaan from "./AuraExchangeSrc/pages/Vimaan";
import Balloon from "./AuraExchangeSrc/pages/Balloon";
import CasinoTv from "./AuraExchangeSrc/pages/CasinoTv";

export const NprRouter = createBrowserRouter([
  {
    path: "/login",
    element: <LoginPage initialMode="login" />,
  },
  {
    path: "/m/login",
    element: <LoginPage initialMode="login" />,
  },
  {
    path: "/register",
    element: <LoginPage initialMode="register" />,
  },
  {
    path: "/m/register",
    element: <LoginPage initialMode="register" />,
  },
  {
    path: "/forgot-password",
    element: <LoginPage initialMode="forgot" />,
  },
  {
    path: "/m/forgot-password",
    element: <LoginPage initialMode="forgot" />,
  },

  // 1. Main NPR77 Application Layout
  {
    path: "/",
    element: <AppLayout />,
    children: [
      {
        index: true,
        element: <Home />,
      },
      {
        path: "home",
        element: <Home />,
      },
      {
        path: "m/home",
        element: <Home />,
      },
      {
        path: "sports",
        element: <SportsPage />,
      },
      {
        path: "sports/:sport",
        element: <SportsPage />,
      },
      {
        path: "casino",
        element: <CasinoPage />,
      },
      {
        path: "promotion",
        element: <PromotionPage />,
      },
      {
        path: "members",
        element: <MembersPage />,
      },
      {
        path: "m/members",
        element: <MembersPage />,
      },
      {
        path: "deposit",
        element: <DepositPage />,
      },
      {
        path: "m/deposit",
        element: <DepositPage />,
      },
      {
        path: "invite",
        element: <InvitePage />,
      },
      {
        path: "m/invite",
        element: <InvitePage />,
      },
      {
        path: "withdrawal",
        element: <WithdrawalPage />,
      },
      {
        path: "m/withdrawal",
        element: <WithdrawalPage />,
      },
      {
        path: "deposit-record",
        element: <DepositWithdrawalRecordPage mode="deposit" />,
      },
      {
        path: "m/deposit-record",
        element: <DepositWithdrawalRecordPage mode="deposit" />,
      },
      {
        path: "withdrawal-record",
        element: <DepositWithdrawalRecordPage mode="withdrawal" />,
      },
      {
        path: "m/withdrawal-record",
        element: <DepositWithdrawalRecordPage mode="withdrawal" />,
      },
      {
        path: "bet-history",
        element: <BetHistoryPage />,
      },
      {
        path: "m/bet-history",
        element: <BetHistoryPage />,
      },
    ],
  },

  // 2. AuraExchange Sports Layout (Cricket, Tennis, Soccer)
  {
    element: (
      <ProtectedRoute navigateTo="/login">
        <AuraHome />
      </ProtectedRoute>
    ),
    children: [
      {
        path: "/cricket",
        element: <CricketMatchesList />,
      },
      {
        path: "/tennis",
        element: <TennisMatchesList />,
      },
      {
        path: "/soccer",
        element: <SoccerMatchesList />,
      },
      {
        path: "/sports/cricket",
        element: <CricketMatchesList />,
      },
      {
        path: "/sports/soccer",
        element: <SoccerMatchesList />,
      },
      {
        path: "/sports/tennis",
        element: <TennisMatchesList />,
      },
      {
        path: "/inplay",
        element: <Inplay />,
      },
      {
        path: "/in-play",
        element: <Inplay />,
      },
      {
        path: "/my-sports",
        element: <QuickLinks />,
      },
      {
        path: "/multi-market",
        element: <MultiMarkets />,
      },
      {
        path: "/bets-history",
        element: <BetHistory />,
      },
      {
        path: "/bet-history",
        element: <BetHistory />,
      },
      {
        path: "/profit-loss",
        element: <ProfitLoss />,
      },
      {
        path: "/account-statement",
        element: <AccountStatement />,
      },
      {
        path: "/password-history",
        element: <PasswordChangeHistory />,
      },
      {
        path: "/activity-log",
        element: <ActiveLogs />,
      },
      {
        path: "/myprofile",
        element: <Profile />,
      },
      {
        path: "/rolling-commission",
        element: <RollingCommission />,
      },
      {
        path: "/userBetHistory",
        element: <UserSingleBet />,
      },
      {
        path: "/account",
        element: <Account />,
      },
      {
        path: "/withdraw",
        element: <AuraWithdraw />,
      },
      {
        path: "/live-casino",
        element: <CasinoHomeNav />,
      },
      {
        path: "/virtual-casino",
        element: <VirtualCasino />,
      },
      {
        path: "/casino-tv/:eventId",
        element: <CasinoTv />,
      },
    ],
  },

  // 3. Standalone Open Bets & Settings Pages (no TopHeader, no BottomNav)
  {
    path: "/open-bets",
    element: (
      <ProtectedRoute navigateTo="/login">
        <OpenBetsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/settings",
    element: (
      <ProtectedRoute navigateTo="/login">
        <SettingsPage />
      </ProtectedRoute>
    ),
  },

  // 4. AuraExchange Full Market Layout (Exchange Odds, Bookmaker, Fancy, Betslip)
  {
    element: (
      <ProtectedRoute navigateTo="/login">
        <LayoutFullPage />
      </ProtectedRoute>
    ),
    children: [
      {
        path: "/full-market",
        element: <CTSfullMarket />,
      },
      {
        path: "/full-market/:exEventId?/:sportId?",
        element: <CTSfullMarket />,
      },
      {
        path: "/casino/:gameId",
        element: <DiamondCasino />,
      },
      {
        path: "/tv/:sportId/:eventId",
        element: <SportsTv />,
      },
    ],
  },

  // 5. Standalone Aura Casino Games & Lobbies
  {
    path: "/casino-lobby",
    element: (
      <ProtectedRoute navigateTo="/login">
        <CasinoLobby />
      </ProtectedRoute>
    ),
  },
  {
    path: "/slot-lobby",
    element: (
      <ProtectedRoute navigateTo="/login">
        <SlotLobby />
      </ProtectedRoute>
    ),
  },
  {
    path: "/virtual-casino/play",
    element: (
      <ProtectedRoute navigateTo="/login">
        <VirtualCasinoPlayer />
      </ProtectedRoute>
    ),
  },
  {
    path: "/vimaan",
    element: (
      <ProtectedRoute navigateTo="/login">
        <Vimaan />
      </ProtectedRoute>
    ),
  },
  {
    path: "/balloon",
    element: (
      <ProtectedRoute navigateTo="/login">
        <Balloon />
      </ProtectedRoute>
    ),
  },
]);
