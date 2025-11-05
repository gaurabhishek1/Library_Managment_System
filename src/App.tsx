import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import Catalog from "./pages/Catalog";
import BookDetail from "./pages/BookDetail";
import AuthorDetail from "./pages/AuthorDetail";
import CategoryDetail from "./pages/CategoryDetail";
import Dashboard from "./pages/Dashboard";
import MyLoans from "./pages/MyLoans";
import MyReservations from "./pages/MyReservations";
import MyFines from "./pages/MyFines";
import Profile from "./pages/Profile";
import LibrarianDashboard from "./pages/LibrarianDashboard";
import CheckInOut from "./pages/CheckInOut";
import BookInventory from "./pages/Librarian/BookInventory";
import MemberManagement from "./pages/Librarian/MemberManagement";
import Analytics from "./pages/Librarian/Analytics";
import Reports from "./pages/Librarian/Reports";
import AdminPanel from "./pages/Admin/AdminPanel";
import UserManagement from "./pages/Admin/UserManagement";
import SystemSettings from "./pages/Admin/SystemSettings";
import AuditLogs from "./pages/Admin/AuditLogs";
import FAQ from "./pages/FAQ";
import ActivityFeed from "./pages/ActivityFeed";
import Subscriptions from "./pages/Subscriptions";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/catalog" element={<Catalog />} />
          <Route path="/book/:id" element={<BookDetail />} />
          <Route path="/author/:id" element={<AuthorDetail />} />
          <Route path="/category/:id" element={<CategoryDetail />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/activity" element={<ActivityFeed />} />
          <Route path="/subscriptions" element={<Subscriptions />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/loans" element={<MyLoans />} />
          <Route path="/reservations" element={<MyReservations />} />
          <Route path="/fines" element={<MyFines />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/librarian" element={<LibrarianDashboard />} />
          <Route path="/librarian/checkout" element={<CheckInOut />} />
          <Route path="/librarian/inventory" element={<BookInventory />} />
          <Route path="/librarian/members" element={<MemberManagement />} />
          <Route path="/librarian/analytics" element={<Analytics />} />
          <Route path="/librarian/reports" element={<Reports />} />
          <Route path="/admin" element={<AdminPanel />} />
          <Route path="/admin/users" element={<UserManagement />} />
          <Route path="/admin/settings" element={<SystemSettings />} />
          <Route path="/admin/logs" element={<AuditLogs />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
