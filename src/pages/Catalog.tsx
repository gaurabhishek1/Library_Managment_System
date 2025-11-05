import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { Search, BookOpen, Filter, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Book {
  id: string;
  title: string;
  subtitle?: string;
  cover_url?: string;
  language: string;
  published_date?: string;
  authors?: { name: string }[];
  categories?: { name: string }[];
  copies?: { status: string }[];
}

const Catalog = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchCategories();
    fetchBooks();
  }, [searchQuery, selectedCategory]);

  const fetchCategories = async () => {
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("name");

    if (error) {
      console.error("Error fetching categories:", error);
      return;
    }

    setCategories(data || []);
  };

  const fetchBooks = async () => {
    setIsLoading(true);
    let query = supabase
      .from("books")
      .select(`
        *,
        book_authors!inner(authors(*)),
        book_categories(categories(*)),
        copies(status)
      `)
      .order("created_at", { ascending: false })
      .limit(50);

    if (searchQuery) {
      query = query.ilike("title", `%${searchQuery}%`);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Error fetching books:", error);
      toast({
        title: "Error",
        description: "Failed to load books. Please try again.",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    // Transform the data
    const transformedBooks = data?.map((book: any) => ({
      ...book,
      authors: book.book_authors?.map((ba: any) => ba.authors),
      categories: book.book_categories?.map((bc: any) => bc.categories),
    })) || [];

    // Filter by category if selected
    let filtered = transformedBooks;
    if (selectedCategory !== "all") {
      filtered = transformedBooks.filter((book: any) =>
        book.categories?.some((cat: any) => cat.id === selectedCategory)
      );
    }

    setBooks(filtered);
    setIsLoading(false);
  };

  const getAvailabilityStatus = (copies: any[] | undefined) => {
    if (!copies || copies.length === 0) return { text: "No copies", variant: "secondary" as const };
    const available = copies.filter((c) => c.status === "available").length;
    if (available > 0) return { text: `${available} available`, variant: "default" as const };
    return { text: "All on loan", variant: "destructive" as const };
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border sticky top-0 z-10 backdrop-blur-lg bg-card/80">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div className="flex items-center gap-2">
                <BookOpen className="h-6 w-6 text-primary" />
                <span className="text-xl font-bold">Library Catalog</span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Button variant="outline" onClick={() => navigate("/auth")}>
                Sign In
              </Button>
              <Button className="btn-hero text-white" onClick={() => navigate("/auth?mode=signup")}>
                Join Now
              </Button>
            </div>
          </div>

          {/* Search and Filters */}
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search books by title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-48">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </header>

      {/* Books Grid */}
      <main className="container mx-auto px-6 py-8">
        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading books...</p>
          </div>
        ) : books.length === 0 ? (
          <div className="text-center py-12">
            <BookOpen className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-bold mb-2">No books found</h3>
            <p className="text-muted-foreground">Try adjusting your search or filters</p>
          </div>
        ) : (
          <>
            <div className="mb-6 text-muted-foreground">
              Found {books.length} {books.length === 1 ? "book" : "books"}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {books.map((book) => {
                const availability = getAvailabilityStatus(book.copies);
                return (
                  <Card
                    key={book.id}
                    className="card-elevated overflow-hidden cursor-pointer hover:scale-105 transition-all duration-300"
                    onClick={() => navigate(`/book/${book.id}`)}
                  >
                    <div className="aspect-[3/4] bg-gradient-cream relative">
                      {book.cover_url ? (
                        <img
                          src={book.cover_url}
                          alt={book.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <BookOpen className="h-16 w-16 text-muted-foreground" />
                        </div>
                      )}
                      <div className="absolute top-2 right-2">
                        <Badge variant={availability.variant}>{availability.text}</Badge>
                      </div>
                    </div>
                    <div className="p-4">
                      <h3 className="font-bold text-lg mb-1 line-clamp-2">{book.title}</h3>
                      {book.subtitle && (
                        <p className="text-sm text-muted-foreground mb-2 line-clamp-1">
                          {book.subtitle}
                        </p>
                      )}
                      {book.authors && book.authors.length > 0 && (
                        <p className="text-sm text-muted-foreground mb-2">
                          by {book.authors.map((a) => a.name).join(", ")}
                        </p>
                      )}
                      {book.categories && book.categories.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {book.categories.slice(0, 2).map((cat, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">
                              {cat.name}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default Catalog;