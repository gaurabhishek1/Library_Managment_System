import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, BookOpen, User, Calendar, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Layout/Navbar";
import BarcodeScanner from "@/components/Scanner/BarcodeScanner";

const CheckInOut = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [profile, setProfile] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<"checkout" | "checkin">("checkout");
  
  // Checkout state
  const [membershipId, setMembershipId] = useState("");
  const [member, setMember] = useState<any>(null);
  const [copyBarcode, setCopyBarcode] = useState("");
  const [copy, setCopy] = useState<any>(null);
  
  // Checkin state
  const [returnBarcode, setReturnBarcode] = useState("");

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
        description: "You need librarian privileges.",
        variant: "destructive",
      });
      navigate("/dashboard");
      return;
    }

    setProfile(profileData);
  };

  const searchMember = async () => {
    if (!membershipId.trim()) {
      toast({ title: "Enter membership ID", variant: "destructive" });
      return;
    }

    const { data, error } = await supabase
      .from("members")
      .select("*, profiles!inner(*)")
      .eq("membership_id", membershipId)
      .single();

    if (error || !data) {
      toast({ title: "Member not found", variant: "destructive" });
      setMember(null);
    } else {
      setMember(data);
      toast({ title: "Member found!" });
    }
  };

  const searchCopy = async () => {
    if (!copyBarcode.trim()) {
      toast({ title: "Enter barcode", variant: "destructive" });
      return;
    }

    const { data, error } = await supabase
      .from("copies")
      .select("*, books(*)")
      .eq("barcode", copyBarcode)
      .single();

    if (error || !data) {
      toast({ title: "Book copy not found", variant: "destructive" });
      setCopy(null);
    } else {
      setCopy(data);
    }
  };

  const handleCheckout = async () => {
    if (!member || !copy || !profile) {
      toast({ title: "Complete all fields", variant: "destructive" });
      return;
    }

    if (copy.status !== "available") {
      toast({ title: "Book not available", variant: "destructive" });
      return;
    }

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 14); // 14 days loan period

    const { error } = await supabase.from("loans").insert({
      member_id: member.id,
      copy_id: copy.id,
      issued_by: profile.id,
      due_at: dueDate.toISOString(),
      status: "active",
    });

    if (error) {
      console.error("Checkout error:", error);
      toast({ title: "Checkout failed", variant: "destructive" });
    } else {
      toast({ title: "Book checked out successfully!" });
      // Reset
      setCopyBarcode("");
      setCopy(null);
    }
  };

  const handleCheckin = async () => {
    if (!returnBarcode.trim() || !profile) {
      toast({ title: "Enter barcode", variant: "destructive" });
      return;
    }

    // Find the copy
    const { data: copyData } = await supabase
      .from("copies")
      .select("*")
      .eq("barcode", returnBarcode)
      .single();

    if (!copyData) {
      toast({ title: "Book not found", variant: "destructive" });
      return;
    }

    // Find active loan
    const { data: loanData } = await supabase
      .from("loans")
      .select("*")
      .eq("copy_id", copyData.id)
      .eq("status", "active")
      .single();

    if (!loanData) {
      toast({ title: "No active loan found", variant: "destructive" });
      return;
    }

    // Check if overdue and calculate fine
    const dueDate = new Date(loanData.due_at);
    const today = new Date();
    let fineAmount = 0;
    
    if (today > dueDate) {
      const daysOverdue = Math.ceil((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
      fineAmount = daysOverdue * 5; // ₹5 per day
    }

    // Update loan
    const { error: loanError } = await supabase
      .from("loans")
      .update({
        status: "returned",
        returned_at: new Date().toISOString(),
        returned_by: profile.id,
        fine_amount: fineAmount,
      })
      .eq("id", loanData.id);

    // Create fine if needed
    if (fineAmount > 0) {
      await supabase.from("fines").insert({
        member_id: loanData.member_id,
        loan_id: loanData.id,
        amount: fineAmount,
        paid: false,
      });
    }

    if (loanError) {
      toast({ title: "Check-in failed", variant: "destructive" });
    } else {
      toast({
        title: "Book returned successfully!",
        description: fineAmount > 0 ? `Fine: ₹${fineAmount}` : undefined,
      });
      setReturnBarcode("");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-6 py-24">
        <Button variant="ghost" onClick={() => navigate("/librarian")} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Dashboard
        </Button>

        <h1 className="text-4xl font-bold mb-8">Check In / Check Out</h1>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="checkout">Check Out</TabsTrigger>
            <TabsTrigger value="checkin">Check In</TabsTrigger>
          </TabsList>

          {/* CHECKOUT TAB */}
          <TabsContent value="checkout" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              {/* Member Search */}
              <Card className="card-elevated p-6">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Step 1: Find Member
                </h3>
                <div className="space-y-4">
                  <div>
                    <Label>Membership ID</Label>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Enter membership ID..."
                        value={membershipId}
                        onChange={(e) => setMembershipId(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && searchMember()}
                      />
                      <Button onClick={searchMember}>Search</Button>
                    </div>
                  </div>
                  
                  {member && (
                    <div className="p-4 bg-indianGreen-500/10 rounded-lg border border-indianGreen-500">
                      <div className="flex items-center gap-2 mb-2">
                        <CheckCircle className="h-5 w-5 text-indianGreen-500" />
                        <span className="font-bold">{member.profiles.full_name}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        ID: {member.membership_id}
                      </p>
                      <Badge className="mt-2">{member.status}</Badge>
                    </div>
                  )}
                </div>
              </Card>

              {/* Book Search */}
              <Card className="card-elevated p-6">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                  <BookOpen className="h-5 w-5" />
                  Step 2: Scan Book
                </h3>
                <BarcodeScanner
                  onScan={(barcode) => {
                    setCopyBarcode(barcode);
                    // Auto search after scan
                    setTimeout(() => searchCopy(), 100);
                  }}
                />
                
                {copy && (
                  <div className="mt-4 p-4 bg-primary/10 rounded-lg border border-primary">
                    <div className="flex gap-4">
                      <div className="w-16 h-24 bg-gradient-cream rounded overflow-hidden flex-shrink-0">
                        {copy.books.cover_url ? (
                          <img src={copy.books.cover_url} alt={copy.books.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <BookOpen className="h-8 w-8 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-bold">{copy.books.title}</h4>
                        <p className="text-sm text-muted-foreground">Copy #{copy.copy_number}</p>
                        <Badge variant={copy.status === "available" ? "default" : "destructive"} className="mt-2">
                          {copy.status}
                        </Badge>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            </div>

            {/* Checkout Summary */}
            {member && copy && (
              <Card className="card-elevated p-6">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Checkout Summary
                </h3>
                <div className="grid md:grid-cols-3 gap-4 mb-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Member</p>
                    <p className="font-medium">{member.profiles.full_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Book</p>
                    <p className="font-medium">{copy.books.title}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Due Date</p>
                    <p className="font-medium">
                      {new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <Button
                  className="w-full btn-hero text-white"
                  onClick={handleCheckout}
                  disabled={copy.status !== "available"}
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Complete Checkout
                </Button>
              </Card>
            )}
          </TabsContent>

          {/* CHECKIN TAB */}
          <TabsContent value="checkin">
            <Card className="card-elevated p-6 max-w-2xl mx-auto">
              <h3 className="font-bold text-lg mb-4">Return Book</h3>
              <BarcodeScanner
                onScan={(barcode) => {
                  setReturnBarcode(barcode);
                  // Auto check-in after scan
                  setTimeout(() => handleCheckin(), 100);
                }}
              />
              <Button
                className="w-full mt-4 btn-hero text-white"
                onClick={handleCheckin}
                disabled={!returnBarcode}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Complete Check-In
              </Button>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default CheckInOut;
