import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { 
  BookOpen, Users, QrCode, Package, Settings, 
  BarChart3, FileText, BookPlus, UserPlus 
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Layout/Navbar";

const LibrarianDashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [stats, setStats] = useState({
    totalBooks: 0,
    totalMembers: 0,
    activeLoans: 0,
    overdueLoans: 0,
    pendingReservations: 0,
  });

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate("/auth");
      return;
    }

    const { data: profileData } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    if (!profileData || (profileData.role !== "librarian" && profileData.role !== "admin")) {
      toast({
        title: "Access Denied",
        description: "You don't have permission to access this page.",
        variant: "destructive",
      });
      navigate("/dashboard");
      return;
    }

    setUser(user);
    setProfile(profileData);
    loadStats();
  };

  const loadStats = async () => {
    // Load statistics
    const [booksRes, membersRes, loansRes, reservationsRes] = await Promise.all([
      supabase.from("books").select("id", { count: "exact", head: true }),
      supabase.from("members").select("id", { count: "exact", head: true }),
      supabase.from("loans").select("id, status", { count: "exact" }).eq("status", "active"),
      supabase.from("reservations").select("id", { count: "exact" }).eq("status", "waiting"),
    ]);

    const overdueRes = await supabase
      .from("loans")
      .select("id", { count: "exact" })
      .eq("status", "overdue");

    setStats({
      totalBooks: booksRes.count || 0,
      totalMembers: membersRes.count || 0,
      activeLoans: loansRes.count || 0,
      overdueLoans: overdueRes.count || 0,
      pendingReservations: reservationsRes.count || 0,
    });
  };

  const quickActions = [
    { icon: QrCode, label: "Check In/Out", action: () => navigate("/librarian/checkout"), color: "gold" },
    { icon: BookPlus, label: "Add Book", action: () => navigate("/librarian/books/add"), color: "saffron" },
    { icon: UserPlus, label: "Add Member", action: () => navigate("/librarian/members/add"), color: "indianGreen" },
    { icon: Package, label: "Inventory", action: () => navigate("/librarian/inventory"), color: "indianBlue" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-6 py-24">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">
            {profile?.role === "admin" ? "Admin Dashboard" : "Librarian Dashboard"}
          </h1>
          <p className="text-muted-foreground">Manage library operations and resources</p>
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          {quickActions.map((action, index) => (
            <Card
              key={index}
              className="card-elevated p-6 cursor-pointer hover:scale-105 transition-transform"
              onClick={action.action}
            >
              <div className={`w-12 h-12 rounded-full bg-${action.color}-500/10 flex items-center justify-center mb-3`}>
                <action.icon className={`h-6 w-6 text-${action.color}-600`} />
              </div>
              <h3 className="font-bold">{action.label}</h3>
            </Card>
          ))}
        </div>

        {/* Statistics */}
        <div className="grid md:grid-cols-5 gap-6 mb-8">
          <Card className="card-elevated p-6">
            <BookOpen className="h-8 w-8 text-primary mb-2" />
            <div className="text-2xl font-bold">{stats.totalBooks}</div>
            <div className="text-sm text-muted-foreground">Total Books</div>
          </Card>
          <Card className="card-elevated p-6">
            <Users className="h-8 w-8 text-primary mb-2" />
            <div className="text-2xl font-bold">{stats.totalMembers}</div>
            <div className="text-sm text-muted-foreground">Active Members</div>
          </Card>
          <Card className="card-elevated p-6">
            <Package className="h-8 w-8 text-indianGreen-500 mb-2" />
            <div className="text-2xl font-bold">{stats.activeLoans}</div>
            <div className="text-sm text-muted-foreground">Active Loans</div>
          </Card>
          <Card className="card-elevated p-6">
            <BookOpen className="h-8 w-8 text-destructive mb-2" />
            <div className="text-2xl font-bold">{stats.overdueLoans}</div>
            <div className="text-sm text-muted-foreground">Overdue</div>
          </Card>
          <Card className="card-elevated p-6">
            <FileText className="h-8 w-8 text-saffron-500 mb-2" />
            <div className="text-2xl font-bold">{stats.pendingReservations}</div>
            <div className="text-sm text-muted-foreground">Reservations</div>
          </Card>
        </div>

        {/* Main Sections */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="books">Books</TabsTrigger>
            <TabsTrigger value="members">Members</TabsTrigger>
            <TabsTrigger value="reports">Reports</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <Card className="card-elevated p-6">
              <h3 className="font-bold text-lg mb-4">Recent Activity</h3>
              <p className="text-muted-foreground">Activity feed coming soon...</p>
            </Card>
          </TabsContent>

          <TabsContent value="books">
            <Card className="card-elevated p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-lg">Book Management</h3>
                <Button className="btn-hero text-white" onClick={() => navigate("/librarian/books/add")}>
                  <BookPlus className="h-4 w-4 mr-2" />
                  Add New Book
                </Button>
              </div>
              <div className="space-y-2">
                <Button variant="outline" className="w-full justify-start" onClick={() => navigate("/librarian/inventory")}>
                  <Package className="h-4 w-4 mr-2" />
                  Manage Inventory
                </Button>
                <Button variant="outline" className="w-full justify-start" onClick={() => navigate("/librarian/books/import")}>
                  <FileText className="h-4 w-4 mr-2" />
                  Import Books (CSV)
                </Button>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="members">
            <Card className="card-elevated p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-lg">Member Management</h3>
                <Button className="btn-hero text-white" onClick={() => navigate("/librarian/members/add")}>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Add New Member
                </Button>
              </div>
              <div className="space-y-2">
                <Button variant="outline" className="w-full justify-start" onClick={() => navigate("/librarian/members")}>
                  <Users className="h-4 w-4 mr-2" />
                  View All Members
                </Button>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="reports">
            <Card className="card-elevated p-6">
              <h3 className="font-bold text-lg mb-4">Reports & Analytics</h3>
              <div className="space-y-2">
                <Button variant="outline" className="w-full justify-start" onClick={() => navigate("/librarian/reports")}>
                  <BarChart3 className="h-4 w-4 mr-2" />
                  View Analytics Dashboard
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <FileText className="h-4 w-4 mr-2" />
                  Export Data
                </Button>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="settings">
            <Card className="card-elevated p-6">
              <h3 className="font-bold text-lg mb-4">System Settings</h3>
              {profile?.role === "admin" && (
                <div className="space-y-2">
                  <Button variant="outline" className="w-full justify-start" onClick={() => navigate("/admin")}>
                    <Settings className="h-4 w-4 mr-2" />
                    Admin Panel
                  </Button>
                </div>
              )}
              <p className="text-sm text-muted-foreground mt-4">
                Configure library policies, branches, and system preferences
              </p>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default LibrarianDashboard;
