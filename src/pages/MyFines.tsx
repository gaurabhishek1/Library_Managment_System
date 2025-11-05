import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { DollarSign, CreditCard, CheckCircle, ArrowLeft, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Layout/Navbar";

interface Fine {
  id: string;
  amount: number;
  paid: boolean;
  created_at: string;
  loans: {
    id: string;
    due_at: string;
    returned_at: string;
    copies: {
      books: {
        title: string;
        subtitle: string;
      };
    };
  } | null;
}

const MyFines = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [fines, setFines] = useState<Fine[]>([]);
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
        description: "You need to be a library member to view fines.",
        variant: "destructive",
      });
      navigate("/dashboard");
      return;
    }

    setMember(memberData);
    await loadFines(memberData.id);
  };

  const loadFines = async (memberId: string) => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from("fines")
      .select(`
        *,
        loans(
          id,
          due_at,
          returned_at,
          copies(
            books(title, subtitle)
          )
        )
      `)
      .eq("member_id", memberId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading fines:", error);
      toast({
        title: "Error",
        description: "Failed to load fines",
        variant: "destructive",
      });
    } else {
      setFines(data || []);
    }
    setIsLoading(false);
  };

  const handlePayFine = async (fineId: string) => {
    toast({
      title: "Payment Processing",
      description: "Payment integration coming soon. Please pay at the library desk.",
    });
  };

  const unpaidFines = fines.filter(f => !f.paid);
  const paidFines = fines.filter(f => f.paid);
  const totalUnpaid = unpaidFines.reduce((sum, f) => sum + parseFloat(f.amount.toString()), 0);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-6 py-24">
        <div className="mb-8">
          <Button variant="ghost" onClick={() => navigate("/dashboard")} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
          <h1 className="text-4xl font-bold mb-2">My Fines</h1>
          <p className="text-muted-foreground">View and pay your library fines</p>
        </div>

        {/* Summary */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="card-elevated p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full gradient-gold flex items-center justify-center">
                <DollarSign className="h-6 w-6 text-white" />
              </div>
              <div>
                <div className="text-2xl font-bold text-destructive">₹{totalUnpaid.toFixed(2)}</div>
                <div className="text-sm text-muted-foreground">Total Outstanding</div>
              </div>
            </div>
          </Card>
          <Card className="card-elevated p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center">
                <CreditCard className="h-6 w-6 text-destructive" />
              </div>
              <div>
                <div className="text-2xl font-bold">{unpaidFines.length}</div>
                <div className="text-sm text-muted-foreground">Unpaid Fines</div>
              </div>
            </div>
          </Card>
          <Card className="card-elevated p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-indianGreen-500/10 flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-indianGreen-500" />
              </div>
              <div>
                <div className="text-2xl font-bold">{paidFines.length}</div>
                <div className="text-sm text-muted-foreground">Paid Fines</div>
              </div>
            </div>
          </Card>
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading fines...</p>
          </div>
        ) : fines.length === 0 ? (
          <Card className="card-elevated p-12 text-center">
            <CheckCircle className="h-16 w-16 text-indianGreen-500 mx-auto mb-4" />
            <h3 className="text-xl font-bold mb-2">No fines!</h3>
            <p className="text-muted-foreground">You have a clean record. Keep it up!</p>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Unpaid Fines */}
            {unpaidFines.length > 0 && (
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-2xl font-bold text-destructive">Outstanding Fines</h2>
                  {totalUnpaid > 0 && (
                    <Button className="btn-hero text-white" onClick={() => toast({ title: "Payment integration coming soon" })}>
                      <CreditCard className="h-4 w-4 mr-2" />
                      Pay All (₹{totalUnpaid.toFixed(2)})
                    </Button>
                  )}
                </div>
                <div className="space-y-4">
                  {unpaidFines.map((fine) => (
                    <Card key={fine.id} className="card-elevated p-6 border-destructive">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-bold text-lg">₹{parseFloat(fine.amount.toString()).toFixed(2)}</h3>
                            <Badge variant="destructive">Unpaid</Badge>
                          </div>
                          {fine.loans && (
                            <div className="space-y-1 text-sm text-muted-foreground">
                              <div className="font-medium text-foreground">
                                {fine.loans.copies.books.title}
                              </div>
                              <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4" />
                                Due date: {new Date(fine.loans.due_at).toLocaleDateString()}
                              </div>
                              {fine.loans.returned_at && (
                                <div className="flex items-center gap-2">
                                  <Calendar className="h-4 w-4" />
                                  Returned: {new Date(fine.loans.returned_at).toLocaleDateString()}
                                </div>
                              )}
                              <div>Fine issued: {new Date(fine.created_at).toLocaleDateString()}</div>
                            </div>
                          )}
                        </div>
                        <Button onClick={() => handlePayFine(fine.id)} className="btn-hero text-white">
                          <CreditCard className="h-4 w-4 mr-2" />
                          Pay Now
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Paid Fines History */}
            {paidFines.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold mb-4">Payment History</h2>
                <div className="space-y-2">
                  {paidFines.map((fine) => (
                    <Card key={fine.id} className="card-elevated p-4">
                      <div className="flex justify-between items-center">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-bold">₹{parseFloat(fine.amount.toString()).toFixed(2)}</span>
                            <Badge className="bg-indianGreen-500">Paid</Badge>
                          </div>
                          {fine.loans && (
                            <p className="text-sm text-muted-foreground">
                              {fine.loans.copies.books.title}
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground">
                            Paid on: {new Date(fine.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <CheckCircle className="h-5 w-5 text-indianGreen-500" />
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Payment Info */}
        <Card className="card-elevated p-6 mt-8">
          <h3 className="font-bold mb-2">Payment Information</h3>
          <ul className="text-sm text-muted-foreground space-y-1">
            <li>• Fines are calculated at ₹5 per day for overdue books</li>
            <li>• Payment can be made online or at the library desk</li>
            <li>• Outstanding fines may affect your borrowing privileges</li>
            <li>• Contact the library for fine waivers or payment plans</li>
          </ul>
        </Card>
      </main>
    </div>
  );
};

export default MyFines;
