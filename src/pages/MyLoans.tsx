import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { BookOpen, Calendar, RefreshCw, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Layout/Navbar";

interface Loan {
  id: string;
  issued_at: string;
  due_at: string;
  returned_at: string | null;
  status: string;
  fine_amount: number;
  copies: {
    barcode: string;
    books: {
      id: string;
      title: string;
      subtitle: string;
      cover_url: string;
    };
  };
}

const MyLoans = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loans, setLoans] = useState<Loan[]>([]);
  const [member, setMember] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate("/auth");
      return;
    }

    const { data: memberData } = await supabase
      .from("members")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (!memberData) {
      toast({
        title: "Not a member",
        description: "You need to be a library member to view loans.",
        variant: "destructive",
      });
      navigate("/dashboard");
      return;
    }

    setMember(memberData);
    await loadLoans(memberData.id);
  };

  const loadLoans = async (memberId: string) => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from("loans")
      .select(`
        *,
        copies!inner(
          barcode,
          books!inner(id, title, subtitle, cover_url)
        )
      `)
      .eq("member_id", memberId)
      .order("issued_at", { ascending: false });

    if (error) {
      console.error("Error loading loans:", error);
      toast({
        title: "Error",
        description: "Failed to load loans",
        variant: "destructive",
      });
    } else {
      setLoans(data || []);
    }
    setIsLoading(false);
  };

  const handleRenew = async (loanId: string) => {
    toast({
      title: "Renewal requested",
      description: "Please contact the library to renew this loan.",
    });
  };

  const activeLoans = loans.filter(l => l.status === "active");
  const overdueLoans = loans.filter(l => l.status === "overdue");
  const returnedLoans = loans.filter(l => l.status === "returned");

  const getStatusBadge = (loan: Loan) => {
    if (loan.status === "overdue") return <Badge variant="destructive">Overdue</Badge>;
    if (loan.status === "returned") return <Badge variant="secondary">Returned</Badge>;
    
    const daysLeft = Math.ceil((new Date(loan.due_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    if (daysLeft <= 3) return <Badge variant="destructive">Due in {daysLeft} days</Badge>;
    return <Badge>Active</Badge>;
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-6 py-24">
        <div className="mb-8">
          <Button variant="ghost" onClick={() => navigate("/dashboard")} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
          <h1 className="text-4xl font-bold mb-2">My Loans</h1>
          <p className="text-muted-foreground">View and manage your borrowed books</p>
        </div>

        {/* Statistics */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="card-elevated p-6">
            <div className="text-2xl font-bold text-primary">{activeLoans.length}</div>
            <div className="text-sm text-muted-foreground">Active Loans</div>
          </Card>
          <Card className="card-elevated p-6">
            <div className="text-2xl font-bold text-destructive">{overdueLoans.length}</div>
            <div className="text-sm text-muted-foreground">Overdue</div>
          </Card>
          <Card className="card-elevated p-6">
            <div className="text-2xl font-bold">{returnedLoans.length}</div>
            <div className="text-sm text-muted-foreground">Returned</div>
          </Card>
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading loans...</p>
          </div>
        ) : loans.length === 0 ? (
          <Card className="card-elevated p-12 text-center">
            <BookOpen className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-bold mb-2">No loans yet</h3>
            <p className="text-muted-foreground mb-4">Browse the catalog to borrow books</p>
            <Button onClick={() => navigate("/catalog")}>Browse Catalog</Button>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Active Loans */}
            {activeLoans.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold mb-4">Active Loans</h2>
                <div className="grid md:grid-cols-2 gap-4">
                  {activeLoans.map((loan) => (
                    <Card key={loan.id} className="card-elevated p-6">
                      <div className="flex gap-4">
                        <div className="w-20 h-28 flex-shrink-0 bg-gradient-cream rounded-lg overflow-hidden">
                          {loan.copies.books.cover_url ? (
                            <img
                              src={loan.copies.books.cover_url}
                              alt={loan.copies.books.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <BookOpen className="h-8 w-8 text-muted-foreground" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between items-start mb-2">
                            <h3 className="font-bold">{loan.copies.books.title}</h3>
                            {getStatusBadge(loan)}
                          </div>
                          {loan.copies.books.subtitle && (
                            <p className="text-sm text-muted-foreground mb-2">
                              {loan.copies.books.subtitle}
                            </p>
                          )}
                          <div className="space-y-1 text-sm text-muted-foreground mb-3">
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4" />
                              Borrowed: {new Date(loan.issued_at).toLocaleDateString()}
                            </div>
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4" />
                              Due: {new Date(loan.due_at).toLocaleDateString()}
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleRenew(loan.id)}
                            className="w-full"
                          >
                            <RefreshCw className="h-4 w-4 mr-2" />
                            Request Renewal
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Overdue Loans */}
            {overdueLoans.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold mb-4 text-destructive">Overdue Loans</h2>
                <div className="grid md:grid-cols-2 gap-4">
                  {overdueLoans.map((loan) => (
                    <Card key={loan.id} className="card-elevated p-6 border-destructive">
                      <div className="flex gap-4">
                        <div className="w-20 h-28 flex-shrink-0 bg-gradient-cream rounded-lg overflow-hidden">
                          {loan.copies.books.cover_url ? (
                            <img
                              src={loan.copies.books.cover_url}
                              alt={loan.copies.books.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <BookOpen className="h-8 w-8 text-muted-foreground" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between items-start mb-2">
                            <h3 className="font-bold">{loan.copies.books.title}</h3>
                            <Badge variant="destructive">Overdue</Badge>
                          </div>
                          <div className="space-y-1 text-sm mb-3">
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Calendar className="h-4 w-4" />
                              Was due: {new Date(loan.due_at).toLocaleDateString()}
                            </div>
                            {loan.fine_amount > 0 && (
                              <div className="text-destructive font-medium">
                                Fine: ₹{loan.fine_amount.toFixed(2)}
                              </div>
                            )}
                          </div>
                          <p className="text-sm text-destructive">
                            Please return this book as soon as possible
                          </p>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Loan History */}
            {returnedLoans.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold mb-4">Loan History</h2>
                <div className="space-y-2">
                  {returnedLoans.slice(0, 10).map((loan) => (
                    <Card key={loan.id} className="card-elevated p-4">
                      <div className="flex justify-between items-center">
                        <div>
                          <h3 className="font-medium">{loan.copies.books.title}</h3>
                          <p className="text-sm text-muted-foreground">
                            Borrowed: {new Date(loan.issued_at).toLocaleDateString()} - 
                            Returned: {loan.returned_at ? new Date(loan.returned_at).toLocaleDateString() : "N/A"}
                          </p>
                        </div>
                        <Badge variant="secondary">Returned</Badge>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default MyLoans;
