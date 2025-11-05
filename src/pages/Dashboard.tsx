import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { BookOpen, LogOut, Book, Clock, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const Dashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [member, setMember] = useState<any>(null);
  const [loans, setLoans] = useState<any[]>([]);
  const [reservations, setReservations] = useState<any[]>([]);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate("/auth");
      return;
    }
    
    setUser(user);
    const { data: profileData } = await supabase.from("profiles").select("*").eq("id", user.id).single();
    setProfile(profileData);

    const { data: memberData } = await supabase.from("members").select("*").eq("user_id", user.id).single();
    setMember(memberData);

    if (memberData) {
      const { data: loansData } = await supabase
        .from("loans")
        .select("*, copies(*, books(*))")
        .eq("member_id", memberData.id)
        .eq("status", "active")
        .order("due_at");
      setLoans(loansData || []);

      const { data: reservationsData } = await supabase
        .from("reservations")
        .select("*, books(*)")
        .eq("member_id", memberData.id)
        .eq("status", "waiting")
        .order("reserved_at");
      setReservations(reservationsData || []);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast({ title: "Logged out successfully" });
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card border-b border-border">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold">Dashboard</span>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={() => navigate("/catalog")}>Browse Catalog</Button>
            <Button variant="outline" onClick={() => navigate("/loans")}>My Loans</Button>
            <Button variant="outline" onClick={() => navigate("/reservations")}>Reservations</Button>
            <Button variant="outline" onClick={() => navigate("/fines")}>Fines</Button>
            <Button variant="ghost" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Welcome back, {profile?.full_name}!</h1>
          <p className="text-muted-foreground">Manage your library account</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="card-elevated p-6">
            <Book className="h-8 w-8 text-primary mb-2" />
            <div className="text-2xl font-bold">{loans.length}</div>
            <div className="text-sm text-muted-foreground">Active Loans</div>
          </Card>
          <Card className="card-elevated p-6">
            <Clock className="h-8 w-8 text-primary mb-2" />
            <div className="text-2xl font-bold">{reservations.length}</div>
            <div className="text-sm text-muted-foreground">Active Reservations</div>
          </Card>
          <Card className="card-elevated p-6">
            <AlertCircle className="h-8 w-8 text-primary mb-2" />
            <div className="text-2xl font-bold">0</div>
            <div className="text-sm text-muted-foreground">Outstanding Fines</div>
          </Card>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card className="card-elevated p-6">
            <h2 className="text-xl font-bold mb-4">Current Loans</h2>
            {loans.length > 0 ? (
              <div className="space-y-4">
                {loans.map((loan) => (
                  <div key={loan.id} className="flex justify-between items-center pb-4 border-b last:border-0">
                    <div>
                      <div className="font-medium">{loan.copies?.books?.title}</div>
                      <div className="text-sm text-muted-foreground">
                        Due: {new Date(loan.due_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">No active loans</p>
            )}
          </Card>

          <Card className="card-elevated p-6">
            <h2 className="text-xl font-bold mb-4">Reservations</h2>
            {reservations.length > 0 ? (
              <div className="space-y-4">
                {reservations.map((res) => (
                  <div key={res.id} className="flex justify-between items-center pb-4 border-b last:border-0">
                    <div>
                      <div className="font-medium">{res.books?.title}</div>
                      <div className="text-sm text-muted-foreground">
                        Reserved: {new Date(res.reserved_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">No active reservations</p>
            )}
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;