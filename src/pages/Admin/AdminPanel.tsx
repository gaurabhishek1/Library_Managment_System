import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Shield, Users, Settings, FileText, Database, Activity } from "lucide-react";
import Navbar from "@/components/Layout/Navbar";

const AdminPanel = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [stats, setStats] = useState({
    totalUsers: 0,
    librarians: 0,
    members: 0,
    systemHealth: "Good"
  });

  useEffect(() => {
    checkAuth();
    fetchStats();
  }, []);

  const checkAuth = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate("/auth");
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin") {
      navigate("/dashboard");
      toast({ title: "Access denied", variant: "destructive" });
    }
  };

  const fetchStats = async () => {
    const { data: profiles } = await supabase.from("profiles").select("role");
    const { data: members } = await supabase.from("members").select("id", { count: "exact" });
    
    const librarians = profiles?.filter(p => p.role === "librarian").length || 0;
    const admins = profiles?.filter(p => p.role === "admin").length || 0;

    setStats({
      totalUsers: profiles?.length || 0,
      librarians: librarians + admins,
      members: members?.length || 0,
      systemHealth: "Good"
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Admin Panel</h1>
          <p className="text-muted-foreground">System administration and management</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="card-elevated p-6">
            <Users className="h-8 w-8 text-primary mb-2" />
            <div className="text-2xl font-bold">{stats.totalUsers}</div>
            <div className="text-sm text-muted-foreground">Total Users</div>
          </Card>

          <Card className="card-elevated p-6">
            <Shield className="h-8 w-8 text-primary mb-2" />
            <div className="text-2xl font-bold">{stats.librarians}</div>
            <div className="text-sm text-muted-foreground">Staff Members</div>
          </Card>

          <Card className="card-elevated p-6">
            <Users className="h-8 w-8 text-primary mb-2" />
            <div className="text-2xl font-bold">{stats.members}</div>
            <div className="text-sm text-muted-foreground">Library Members</div>
          </Card>

          <Card className="card-elevated p-6">
            <Activity className="h-8 w-8 text-primary mb-2" />
            <div className="text-2xl font-bold">{stats.systemHealth}</div>
            <div className="text-sm text-muted-foreground">System Status</div>
          </Card>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card
            className="card-elevated p-6 cursor-pointer hover:scale-105 transition-transform"
            onClick={() => navigate("/admin/users")}
          >
            <Users className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-xl font-bold mb-2">User Management</h3>
            <p className="text-muted-foreground">Manage user roles and permissions</p>
            <Button className="mt-4 w-full">Manage Users</Button>
          </Card>

          <Card
            className="card-elevated p-6 cursor-pointer hover:scale-105 transition-transform"
            onClick={() => navigate("/admin/settings")}
          >
            <Settings className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-xl font-bold mb-2">System Settings</h3>
            <p className="text-muted-foreground">Configure library settings and policies</p>
            <Button className="mt-4 w-full">Configure</Button>
          </Card>

          <Card
            className="card-elevated p-6 cursor-pointer hover:scale-105 transition-transform"
            onClick={() => navigate("/admin/logs")}
          >
            <FileText className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-xl font-bold mb-2">Audit Logs</h3>
            <p className="text-muted-foreground">View system activity and changes</p>
            <Button className="mt-4 w-full">View Logs</Button>
          </Card>

          <Card className="card-elevated p-6">
            <Database className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-xl font-bold mb-2">Database</h3>
            <p className="text-muted-foreground">Database health and backups</p>
            <Button className="mt-4 w-full" variant="outline">View Backend</Button>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default AdminPanel;