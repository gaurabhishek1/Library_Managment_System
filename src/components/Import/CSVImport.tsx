import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Upload, FileSpreadsheet, CheckCircle, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface CSVRow {
  title: string;
  isbn?: string;
  publisher?: string;
  language?: string;
  pages?: string;
  description?: string;
  author?: string;
}

const CSVImport = () => {
  const { toast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<CSVRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [results, setResults] = useState<{ success: number; failed: number } | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    if (!selectedFile.name.endsWith('.csv')) {
      toast({ title: "Please select a CSV file", variant: "destructive" });
      return;
    }

    setFile(selectedFile);
    parseCSV(selectedFile);
  };

  const parseCSV = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const lines = text.split('\n').filter(line => line.trim());
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      
      const data = lines.slice(1, 11).map(line => {
        const values = line.split(',').map(v => v.trim());
        const row: any = {};
        headers.forEach((header, idx) => {
          row[header] = values[idx] || '';
        });
        return row;
      });

      setPreview(data);
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    if (!file) return;

    setImporting(true);
    let success = 0;
    let failed = 0;

    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const text = e.target?.result as string;
        const lines = text.split('\n').filter(line => line.trim());
        const headers = lines[0].split(',').map(h => h.trim().toLowerCase());

        for (let i = 1; i < lines.length; i++) {
          try {
            const values = lines[i].split(',').map(v => v.trim());
            const row: any = {};
            headers.forEach((header, idx) => {
              row[header] = values[idx] || '';
            });

            // Insert book
            const { data: bookData, error: bookError } = await supabase
              .from('books')
              .insert({
                title: row.title,
                isbn: row.isbn || null,
                publisher: row.publisher || null,
                language: row.language || 'English',
                pages: row.pages ? parseInt(row.pages) : null,
                description: row.description || null
              })
              .select()
              .single();

            if (bookError) throw bookError;

            // Handle author if provided
            if (row.author && bookData) {
              const { data: authorData } = await supabase
                .from('authors')
                .select('id')
                .eq('name', row.author)
                .single();

              if (authorData) {
                await supabase.from('book_authors').insert({
                  book_id: bookData.id,
                  author_id: authorData.id
                });
              } else {
                // Create new author
                const { data: newAuthor } = await supabase
                  .from('authors')
                  .insert({ name: row.author })
                  .select()
                  .single();

                if (newAuthor) {
                  await supabase.from('book_authors').insert({
                    book_id: bookData.id,
                    author_id: newAuthor.id
                  });
                }
              }
            }

            success++;
          } catch (error) {
            console.error('Error importing row:', error);
            failed++;
          }
        }

        setResults({ success, failed });
        toast({ 
          title: `Import complete: ${success} successful, ${failed} failed`,
          variant: failed > 0 ? "destructive" : "default"
        });
      };

      reader.readAsText(file);
    } catch (error) {
      toast({ title: "Import failed", variant: "destructive" });
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex items-center gap-3 mb-4">
          <FileSpreadsheet className="h-6 w-6 text-primary" />
          <h3 className="text-xl font-bold">CSV Book Import</h3>
        </div>

        <div className="space-y-4">
          <div>
            <Label>Select CSV File</Label>
            <Input
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              className="mt-2"
            />
            <p className="text-sm text-muted-foreground mt-2">
              CSV should have columns: title, isbn, publisher, language, pages, description, author
            </p>
          </div>

          {preview.length > 0 && (
            <div>
              <h4 className="font-semibold mb-2">Preview (first 10 rows):</h4>
              <div className="border rounded-md overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Author</TableHead>
                      <TableHead>ISBN</TableHead>
                      <TableHead>Publisher</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {preview.map((row, idx) => (
                      <TableRow key={idx}>
                        <TableCell>{row.title}</TableCell>
                        <TableCell>{row.author || '-'}</TableCell>
                        <TableCell>{row.isbn || '-'}</TableCell>
                        <TableCell>{row.publisher || '-'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          {file && (
            <Button 
              onClick={handleImport} 
              disabled={importing}
              className="w-full"
            >
              <Upload className="h-4 w-4 mr-2" />
              {importing ? "Importing..." : "Import Books"}
            </Button>
          )}

          {results && (
            <Card className="p-4 bg-muted">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <span>Success: {results.success}</span>
                </div>
                {results.failed > 0 && (
                  <div className="flex items-center gap-2">
                    <XCircle className="h-5 w-5 text-destructive" />
                    <span>Failed: {results.failed}</span>
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>
      </Card>
    </div>
  );
};

export default CSVImport;
