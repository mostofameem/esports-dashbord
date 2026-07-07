import { Routes, Route } from "react-router-dom";

import { ComingSoon } from "@/components/ComingSoon";
import { MainLayout } from "@/components/layout/MainLayout";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import Dashboard from "@/pages/Dashboard";
import Fixtures from "@/pages/Fixtures";
import Groups from "@/pages/Groups";
import Knockout from "@/pages/Knockout";
import Login from "@/pages/Login";
import MatchDetail from "@/pages/MatchDetail";
import PlayerProfile from "@/pages/PlayerProfile";
import Players from "@/pages/Players";
import ThemeDemo from "@/pages/_ThemeDemo";
import TopScorers from "@/pages/TopScorers";
import AdminOverview from "@/pages/admin/AdminOverview";
import AdminPlayers from "@/pages/admin/AdminPlayers";
import AdminGroups from "@/pages/admin/AdminGroups";
import AdminFixtures from "@/pages/admin/AdminFixtures";
import AdminResults from "@/pages/admin/AdminResults";
import AdminKnockout from "@/pages/admin/AdminKnockout";
import AdminSettings from "@/pages/admin/AdminSettings";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<MainLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/groups" element={<Groups />} />
        <Route path="/fixtures" element={<Fixtures />} />
        <Route path="/knockout" element={<Knockout />} />
        <Route path="/scorers" element={<TopScorers />} />
        <Route path="/players" element={<Players />} />
        <Route path="/players/:id" element={<PlayerProfile />} />
        <Route path="/matches/:id" element={<MatchDetail />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminOverview />} />
            <Route path="/admin/players" element={<AdminPlayers />} />
            <Route path="/admin/groups" element={<AdminGroups />} />
            <Route path="/admin/fixtures" element={<AdminFixtures />} />
            <Route path="/admin/results" element={<AdminResults />} />
            <Route path="/admin/knockout" element={<AdminKnockout />} />
            <Route path="/admin/settings" element={<AdminSettings />} />
          </Route>
        </Route>

        <Route path="/theme-demo" element={<ThemeDemo />} />
      </Route>

      <Route
        path="*"
        element={
          <ComingSoon
            title="Page Not Found"
            description="The page you were looking for does not exist."
          />
        }
      />
    </Routes>
  );
}
