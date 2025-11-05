import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Layout/Navbar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BookOpen } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const CategoryDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [category, setCategory] = useState<any>(null);
  const [books, setBooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCategoryData();
  }, [id]);

  const fetchCategoryData = async () => {
    try {
      // Fetch category details
      const { data: categoryData, error: categoryError } = await supabase
        .from("categories")
        .select("*")
        .eq("id", id)
        .single();

      if (categoryError) throw categoryError;
      setCategory(categoryData);

      // Fetch books in this category
      const { data: booksData, error: booksError } = await supabase
        .from("book_categories")
        .select("books(*, book_authors(authors(name)))")
        .eq("category_id", id);

      if (booksError) throw booksError;
      setBooks(booksData?.map((bc: any) => bc.books) || []);
    } catch (error) {
      toast({ title: "Error loading category data", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="container mx-auto px-6 py-8">
          <p>Loading...</p>
        </main>
      </div>
    );
  }

  if (!category) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="container mx-auto px-6 py-8">
          <p>Category not found</p>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-6 py-8">
        <Card className="card-elevated p-8 mb-8">
          <h1 className="text-4xl font-bold mb-4">{category.name}</h1>
          {category.description && (
            <p className="text-lg text-muted-foreground">{category.description}</p>
          )}
        </Card>

        <div className="mb-4">
          <h2 className="text-2xl font-bold">Books in {category.name}</h2>
          <p className="text-muted-foreground">{books.length} book(s) available</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {books.map((book) => (
            <Card
              key={book.id}
              className="card-elevated p-6 cursor-pointer hover:scale-105 transition-transform"
              onClick={() => navigate(`/book/${book.id}`)}
            >
              {book.cover_url && (
                <img
                  src={book.cover_url}
                  alt={book.title}
                  className="w-full h-48 object-cover rounded-lg mb-4"
                />
              )}
              <h3 className="font-bold text-lg mb-2">{book.title}</h3>
              {book.subtitle && (
                <p className="text-sm text-muted-foreground mb-2">{book.subtitle}</p>
              )}
              <div className="flex flex-wrap gap-2 mb-2">
                {book.book_authors?.map((ba: any, idx: number) => (
                  <Badge key={idx} variant="outline">
                    {ba.authors?.name}
                  </Badge>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">
                {book.publisher} • {book.published_date ? new Date(book.published_date).getFullYear() : 'N/A'}
              </p>
            </Card>
          ))}
        </div>

        {books.length === 0 && (
          <Card className="p-8 text-center">
            <BookOpen className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground">No books in this category yet.</p>
          </Card>
        )}
      </main>
    </div>
  );
};

export default CategoryDetail;