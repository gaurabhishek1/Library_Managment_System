import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { BookOpen, Calendar, X, ArrowLeft, Bell } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Layout/Navbar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Reservation {
  id: string;
  reserved_at: string;
  status: string;
  notify_sent: boolean;
  books: {
    id: string;
    title: string;
    subtitle: string;
    cover_url: string;
  };
}

const MyReservations = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [member, setMember] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [cancelId, setCancelId] = useState<string | null>(null);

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
        description: "You need to be a library member to view reservations.",
        variant: "destructive",
      });
      navigate("/dashboard");
      return;
    }

    setMember(memberData);
    await loadReservations(memberData.id);
  };

  const loadReservations = async (memberId: string) => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from("reservations")
      .select(`
        *,
        books!inner(id, title, subtitle, cover_url)
      `)
      .eq("member_id", memberId)
      .order("reserved_at", { ascending: false });

    if (error) {
      console.error("Error loading reservations:", error);
      toast({
        title: "Error",
        description: "Failed to load reservations",
        variant: "destructive",
      });
    } else {
      setReservations(data || []);
    }
    setIsLoading(false);
  };

  const handleCancelReservation = async (reservationId: string) => {
    const { error } = await supabase
      .from("reservations")
      .update({ status: "cancelled" })
      .eq("id", reservationId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to cancel reservation",
        variant: "destructive",
      });
    } else {
      toast({ title: "Reservation cancelled" });
      if (member) {
        loadReservations(member.id);
      }
    }
    setCancelId(null);
  };

  const waitingReservations = reservations.filter(r => r.status === "waiting");
  const readyReservations = reservations.filter(r => r.status === "ready");
  const completedReservations = reservations.filter(r => r.status === "fulfilled" || r.status === "cancelled" || r.status === "expired");

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "waiting": return <Badge>Waiting</Badge>;
      case "ready": return <Badge className="bg-indianGreen-500">Ready for Pickup</Badge>;
      case "fulfilled": return <Badge variant="secondary">Fulfilled</Badge>;
      case "cancelled": return <Badge variant="secondary">Cancelled</Badge>;
      case "expired": return <Badge variant="destructive">Expired</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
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
          <h1 className="text-4xl font-bold mb-2">My Reservations</h1>
          <p className="text-muted-foreground">Manage your book reservations and holds</p>
        </div>

        {/* Statistics */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="card-elevated p-6">
            <div className="text-2xl font-bold">{waitingReservations.length}</div>
            <div className="text-sm text-muted-foreground">Waiting</div>
          </Card>
          <Card className="card-elevated p-6 border-indianGreen-500">
            <div className="text-2xl font-bold text-indianGreen-500">{readyReservations.length}</div>
            <div className="text-sm text-muted-foreground">Ready for Pickup</div>
          </Card>
          <Card className="card-elevated p-6">
            <div className="text-2xl font-bold">{completedReservations.length}</div>
            <div className="text-sm text-muted-foreground">Completed</div>
          </Card>
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading reservations...</p>
          </div>
        ) : reservations.length === 0 ? (
          <Card className="card-elevated p-12 text-center">
            <BookOpen className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-bold mb-2">No reservations</h3>
            <p className="text-muted-foreground mb-4">Browse the catalog to reserve books</p>
            <Button onClick={() => navigate("/catalog")}>Browse Catalog</Button>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Ready for Pickup */}
            {readyReservations.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <Bell className="h-6 w-6 text-indianGreen-500" />
                  Ready for Pickup
                </h2>
                <div className="grid md:grid-cols-2 gap-4">
                  {readyReservations.map((reservation) => (
                    <Card key={reservation.id} className="card-elevated p-6 border-indianGreen-500">
                      <div className="flex gap-4">
                        <div className="w-20 h-28 flex-shrink-0 bg-gradient-cream rounded-lg overflow-hidden">
                          {reservation.books.cover_url ? (
                            <img
                              src={reservation.books.cover_url}
                              alt={reservation.books.title}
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
                            <h3 className="font-bold">{reservation.books.title}</h3>
                            {getStatusBadge(reservation.status)}
                          </div>
                          {reservation.books.subtitle && (
                            <p className="text-sm text-muted-foreground mb-2">
                              {reservation.books.subtitle}
                            </p>
                          )}
                          <div className="text-sm text-muted-foreground mb-3">
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4" />
                              Reserved: {new Date(reservation.reserved_at).toLocaleDateString()}
                            </div>
                          </div>
                          <p className="text-sm font-medium text-indianGreen-600 mb-3">
                            Your book is ready! Please pick it up within 3 days.
                          </p>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setCancelId(reservation.id)}
                            className="w-full"
                          >
                            <X className="h-4 w-4 mr-2" />
                            Cancel Reservation
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Waiting Reservations */}
            {waitingReservations.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold mb-4">Waiting</h2>
                <div className="grid md:grid-cols-2 gap-4">
                  {waitingReservations.map((reservation) => (
                    <Card key={reservation.id} className="card-elevated p-6">
                      <div className="flex gap-4">
                        <div className="w-20 h-28 flex-shrink-0 bg-gradient-cream rounded-lg overflow-hidden">
                          {reservation.books.cover_url ? (
                            <img
                              src={reservation.books.cover_url}
                              alt={reservation.books.title}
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
                            <h3 className="font-bold">{reservation.books.title}</h3>
                            {getStatusBadge(reservation.status)}
                          </div>
                          {reservation.books.subtitle && (
                            <p className="text-sm text-muted-foreground mb-2">
                              {reservation.books.subtitle}
                            </p>
                          )}
                          <div className="text-sm text-muted-foreground mb-3">
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4" />
                              Reserved: {new Date(reservation.reserved_at).toLocaleDateString()}
                            </div>
                          </div>
                          <p className="text-sm text-muted-foreground mb-3">
                            We'll notify you when your book is ready for pickup.
                          </p>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setCancelId(reservation.id)}
                            className="w-full"
                          >
                            <X className="h-4 w-4 mr-2" />
                            Cancel Reservation
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Completed Reservations */}
            {completedReservations.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold mb-4">Completed</h2>
                <div className="space-y-2">
                  {completedReservations.slice(0, 10).map((reservation) => (
                    <Card key={reservation.id} className="card-elevated p-4">
                      <div className="flex justify-between items-center">
                        <div>
                          <h3 className="font-medium">{reservation.books.title}</h3>
                          <p className="text-sm text-muted-foreground">
                            Reserved: {new Date(reservation.reserved_at).toLocaleDateString()}
                          </p>
                        </div>
                        {getStatusBadge(reservation.status)}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <AlertDialog open={!!cancelId} onOpenChange={() => setCancelId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Reservation?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to cancel this reservation? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>No, keep it</AlertDialogCancel>
            <AlertDialogAction onClick={() => cancelId && handleCancelReservation(cancelId)}>
              Yes, cancel reservation
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default MyReservations;
