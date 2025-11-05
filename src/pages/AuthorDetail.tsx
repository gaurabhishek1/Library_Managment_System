import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Layout/Navbar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, BookOpen } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const AuthorDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [author, setAuthor] = useState<any>(null);
  const [books, setBooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAuthorData();
  }, [id]);

  const fetchAuthorData = async () => {
    try {
      // Fetch author details
      const { data: authorData, error: authorError } = await supabase
        .from("authors")
        .select("*")
        .eq("id", id)
        .single();

      if (authorError) throw authorError;
      setAuthor(authorData);

      // Fetch author's books
      const { data: booksData, error: booksError } = await supabase
        .from("book_authors")
        .select("books(*, book_categories(categories(name)))")
        .eq("author_id", id);

      if (booksError) throw booksError;
      setBooks(booksData?.map((ba: any) => ba.books) || []);
    } catch (error) {
      toast({ title: "Error loading author data", variant: "destructive" });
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

  if (!author) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="container mx-auto px-6 py-8">
          <p>Author not found</p>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-6 py-8">
        <Card className="card-elevated p-8 mb-8">
          <div className="flex items-start gap-6">
            <div className="flex-1">
              <h1 className="text-4xl font-bold mb-4">{author.name}</h1>
              {author.bio && (
                <p className="text-lg text-muted-foreground mb-4">{author.bio}</p>
              )}
              {author.wiki_url && (
                <Button variant="outline" onClick={() => window.open(author.wiki_url, '_blank')}>
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Wikipedia
                </Button>
              )}
            </div>
          </div>
        </Card>

        <div className="mb-4">
          <h2 className="text-2xl font-bold">Books by {author.name}</h2>
          <p className="text-muted-foreground">{books.length} book(s) in our collection</p>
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
                {book.book_categories?.map((bc: any, idx: number) => (
                  <Badge key={idx} variant="outline">
                    {bc.categories?.name}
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
            <p className="text-muted-foreground">No books available by this author yet.</p>
          </Card>
        )}
      </main>
    </div>
  );
};

export default AuthorDetail;