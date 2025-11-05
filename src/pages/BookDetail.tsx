import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, BookOpen, Calendar, Globe, FileText, Tag, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const BookDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [book, setBook] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [member, setMember] = useState<any>(null);

  useEffect(() => {
    fetchBook();
    checkAuth();
  }, [id]);

  const checkAuth = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setUser(user);

    if (user) {
      const { data: memberData } = await supabase
        .from("members")
        .select("*")
        .eq("user_id", user.id)
        .single();
      setMember(memberData);
    }
  };

  const fetchBook = async () => {
    const { data, error } = await supabase
      .from("books")
      .select(`
        *,
        book_authors(authors(*)),
        book_categories(categories(*)),
        copies(id, status, barcode, branch_id, branches(*))
      `)
      .eq("id", id)
      .single();

    if (error) {
      console.error("Error fetching book:", error);
      toast({
        title: "Error",
        description: "Failed to load book details.",
        variant: "destructive",
      });
      navigate("/catalog");
      return;
    }

    setBook({
      ...data,
      authors: data.book_authors?.map((ba: any) => ba.authors),
      categories: data.book_categories?.map((bc: any) => bc.categories),
    });
    setIsLoading(false);
  };

  const handleReserve = async () => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to reserve books.",
      });
      navigate("/auth");
      return;
    }

    if (!member) {
      toast({
        title: "Membership Required",
        description: "You need to be a member to reserve books.",
        variant: "destructive",
      });
      return;
    }

    const { error } = await supabase
      .from("reservations")
      .insert({
        book_id: id,
        member_id: member.id,
      });

    if (error) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Success!",
      description: "Book reserved successfully. You'll be notified when it's ready.",
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading book details...</p>
        </div>
      </div>
    );
  }

  if (!book) return null;

  const availableCopies = book.copies?.filter((c: any) => c.status === "available") || [];
  const totalCopies = book.copies?.length || 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <Button variant="ghost" onClick={() => navigate("/catalog")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Catalog
          </Button>
          <div className="flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold">Library System</span>
          </div>
        </div>
      </header>

      {/* Book Details */}
      <main className="container mx-auto px-6 py-8">
        <div className="grid md:grid-cols-3 gap-8">
          {/* Book Cover */}
          <div>
            <Card className="card-elevated overflow-hidden">
              <div className="aspect-[3/4] bg-gradient-cream">
                {book.cover_url ? (
                  <img
                    src={book.cover_url}
                    alt={book.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <BookOpen className="h-24 w-24 text-muted-foreground" />
                  </div>
                )}
              </div>
            </Card>

            {/* Availability */}
            <Card className="card-elevated p-4 mt-4">
              <h3 className="font-bold mb-2">Availability</h3>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Total Copies:</span>
                  <Badge>{totalCopies}</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Available:</span>
                  <Badge variant={availableCopies.length > 0 ? "default" : "destructive"}>
                    {availableCopies.length}
                  </Badge>
                </div>
              </div>
              <Button
                className="w-full mt-4 btn-hero text-white"
                onClick={handleReserve}
                disabled={availableCopies.length === 0}
              >
                {availableCopies.length > 0 ? "Reserve This Book" : "Currently Unavailable"}
              </Button>
            </Card>
          </div>

          {/* Book Information */}
          <div className="md:col-span-2 space-y-6">
            <div>
              <h1 className="text-4xl font-bold mb-2">{book.title}</h1>
              {book.subtitle && (
                <p className="text-xl text-muted-foreground mb-4">{book.subtitle}</p>
              )}
              {book.authors && book.authors.length > 0 && (
                <div className="flex items-center gap-2 mb-4">
                  <User className="h-5 w-5 text-muted-foreground" />
                  <span className="text-lg">
                    {book.authors.map((a: any) => a.name).join(", ")}
                  </span>
                </div>
              )}
            </div>

            {/* Metadata */}
            <Card className="card-elevated p-6">
              <h3 className="text-xl font-bold mb-4">Book Information</h3>
              <div className="grid md:grid-cols-2 gap-4">
                {book.isbn && (
                  <div className="flex items-start gap-2">
                    <Tag className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <div className="text-sm text-muted-foreground">ISBN</div>
                      <div className="font-medium">{book.isbn}</div>
                    </div>
                  </div>
                )}
                {book.published_date && (
                  <div className="flex items-start gap-2">
                    <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <div className="text-sm text-muted-foreground">Published</div>
                      <div className="font-medium">{new Date(book.published_date).getFullYear()}</div>
                    </div>
                  </div>
                )}
                {book.language && (
                  <div className="flex items-start gap-2">
                    <Globe className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <div className="text-sm text-muted-foreground">Language</div>
                      <div className="font-medium">{book.language}</div>
                    </div>
                  </div>
                )}
                {book.pages && (
                  <div className="flex items-start gap-2">
                    <FileText className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <div className="text-sm text-muted-foreground">Pages</div>
                      <div className="font-medium">{book.pages}</div>
                    </div>
                  </div>
                )}
                {book.publisher && (
                  <div className="flex items-start gap-2">
                    <BookOpen className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <div className="text-sm text-muted-foreground">Publisher</div>
                      <div className="font-medium">{book.publisher}</div>
                    </div>
                  </div>
                )}
              </div>
            </Card>

            {/* Description */}
            {book.description && (
              <Card className="card-elevated p-6">
                <h3 className="text-xl font-bold mb-4">Description</h3>
                <p className="text-muted-foreground leading-relaxed">{book.description}</p>
              </Card>
            )}

            {/* Categories */}
            {book.categories && book.categories.length > 0 && (
              <Card className="card-elevated p-6">
                <h3 className="text-xl font-bold mb-4">Categories</h3>
                <div className="flex flex-wrap gap-2">
                  {book.categories.map((cat: any) => (
                    <Badge key={cat.id} variant="secondary" className="px-3 py-1">
                      {cat.name}
                    </Badge>
                  ))}
                </div>
              </Card>
            )}

            {/* Copies by Branch */}
            {book.copies && book.copies.length > 0 && (
              <Card className="card-elevated p-6">
                <h3 className="text-xl font-bold mb-4">Copies by Location</h3>
                <div className="space-y-3">
                  {book.copies.map((copy: any) => (
                    <div key={copy.id} className="flex justify-between items-center py-2 border-b last:border-0">
                      <div>
                        <div className="font-medium">{copy.branches?.name || "Unknown Branch"}</div>
                        <div className="text-sm text-muted-foreground">Barcode: {copy.barcode}</div>
                      </div>
                      <Badge variant={copy.status === "available" ? "default" : "secondary"}>
                        {copy.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default BookDetail;