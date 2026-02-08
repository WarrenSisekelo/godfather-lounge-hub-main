import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ErrorBoundary from "./components/ErrorBoundary";
import Home from "./pages/Home";
import Menu from "./pages/Menu";
import Events from "./pages/Events";
import Gallery from "./pages/Gallery";
import Bookings from "./pages/Bookings";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Tournaments from "./pages/Tournaments";
import TournamentDetails from "./pages/TournamentDetails";
import TournamentRegistration from "./pages/TournamentRegistration";
import TournamentBracket from "./pages/TournamentBracket";
import Leaderboard from "./pages/Leaderboard";
import Auth from "./pages/Auth";
import UserDashboard from "./pages/UserDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import AdminUserManagement from "./pages/AdminUserManagement";
import AdminBookingsManagement from "./pages/AdminBookingsManagement";
import AdminMessagesManagement from "./pages/AdminMessagesManagement";
import AdminGalleryManagement from "./pages/AdminGalleryManagement";
import CreateTournament from "./pages/CreateTournament";
import ManageTournament from "./pages/ManageTournament";
import PlayerProfile from "./pages/PlayerProfile";
import PlayerStatsDashboard from "./pages/PlayerStatsDashboard";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <div className="flex flex-col min-h-screen">
          <Navbar />
          <main className="flex-1">
            <ErrorBoundary>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/menu" element={<Menu />} />
                <Route path="/events" element={<Events />} />
                <Route path="/gallery" element={<Gallery />} />
                <Route path="/bookings" element={<Bookings />} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/auth" element={<Auth />} />
                <Route path="/dashboard" element={<UserDashboard />} />
                <Route path="/tournaments" element={<Tournaments />} />
                <Route path="/tournaments/:id" element={<TournamentDetails />} />
                <Route path="/tournaments/:id/register" element={<TournamentRegistration />} />
                <Route path="/tournaments/:id/bracket" element={<TournamentBracket />} />
                <Route path="/tournaments/leaderboard" element={<Leaderboard />} />
                <Route path="/player/:id" element={<PlayerProfile />} />
                <Route path="/player/:id/stats" element={<PlayerStatsDashboard />} />
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route path="/admin/users" element={<AdminUserManagement />} />
                <Route path="/admin/bookings" element={<AdminBookingsManagement />} />
                <Route path="/admin/messages" element={<AdminMessagesManagement />} />
                <Route path="/admin/gallery" element={<AdminGalleryManagement />} />
                <Route path="/admin/tournaments/create" element={<CreateTournament />} />
                <Route path="/admin/tournaments/:id/manage" element={<ManageTournament />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </ErrorBoundary>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
