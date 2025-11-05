import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { FileDown, FileText, FileSpreadsheet } from "lucide-react";
import Navbar from "@/components/Layout/Navbar";

const Reports = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [reportType, setReportType] = useState("loans");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate("/auth");
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "librarian" && profile?.role !== "admin") {
      navigate("/dashboard");
    }
  };

  const generateCSV = async () => {
    setIsGenerating(true);
    
    try {
      let data: any[] = [];
      let headers: string[] = [];
      let filename = "";

      switch (reportType) {
        case "loans":
          const { data: loansData } = await supabase
            .from("loans")
            .select("*, members(membership_id, profiles(full_name)), copies(barcode, books(title))")
            .gte("issued_at", dateFrom || "2000-01-01")
            .lte("issued_at", dateTo || new Date().toISOString());
          
          data = loansData || [];
          headers = ["Loan ID", "Member", "Book", "Issued At", "Due At", "Status"];
          filename = `loans_report_${new Date().toISOString().split('T')[0]}.csv`;
          
          const loansCSV = [
            headers.join(","),
            ...data.map(loan => [
              loan.id,
              loan.members?.profiles?.full_name || "N/A",
              loan.copies?.books?.title || "N/A",
              new Date(loan.issued_at).toLocaleDateString(),
              new Date(loan.due_at).toLocaleDateString(),
              loan.status
            ].join(","))
          ].join("\n");
          
          downloadCSV(loansCSV, filename);
          break;

        case "members":
          const { data: membersData } = await supabase
            .from("members")
            .select("*, profiles(full_name, phone), branches(name)");
          
          data = membersData || [];
          headers = ["Membership ID", "Name", "Phone", "Branch", "Status", "Member Since"];
          filename = `members_report_${new Date().toISOString().split('T')[0]}.csv`;
          
          const membersCSV = [
            headers.join(","),
            ...data.map(member => [
              member.membership_id,
              member.profiles?.full_name || "N/A",
              member.profiles?.phone || "N/A",
              member.branches?.name || "N/A",
              member.status,
              new Date(member.member_since).toLocaleDateString()
            ].join(","))
          ].join("\n");
          
          downloadCSV(membersCSV, filename);
          break;

        case "fines":
          const { data: finesData } = await supabase
            .from("fines")
            .select("*, members(membership_id, profiles(full_name))")
            .gte("created_at", dateFrom || "2000-01-01")
            .lte("created_at", dateTo || new Date().toISOString());
          
          data = finesData || [];
          headers = ["Fine ID", "Member", "Amount", "Paid", "Created At"];
          filename = `fines_report_${new Date().toISOString().split('T')[0]}.csv`;
          
          const finesCSV = [
            headers.join(","),
            ...data.map(fine => [
              fine.id,
              fine.members?.profiles?.full_name || "N/A",
              fine.amount,
              fine.paid ? "Yes" : "No",
              new Date(fine.created_at).toLocaleDateString()
            ].join(","))
          ].join("\n");
          
          downloadCSV(finesCSV, filename);
          break;

        case "books":
          const { data: booksData } = await supabase
            .from("books")
            .select("*, copies(count)");
          
          data = booksData || [];
          headers = ["Title", "ISBN", "Publisher", "Language", "Total Copies"];
          filename = `books_inventory_${new Date().toISOString().split('T')[0]}.csv`;
          
          const booksCSV = [
            headers.join(","),
            ...data.map(book => [
              `"${book.title}"`,
              book.isbn || "N/A",
              book.publisher || "N/A",
              book.language,
              book.copies?.[0]?.count || 0
            ].join(","))
          ].join("\n");
          
          downloadCSV(booksCSV, filename);
          break;
      }

      toast({ title: "Report generated successfully" });
    } catch (error) {
      toast({ title: "Error generating report", variant: "destructive" });
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadCSV = (csvContent: string, filename: string) => {
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Reports & Exports</h1>
          <p className="text-muted-foreground">Generate and download library reports</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="card-elevated p-6 lg:col-span-2">
            <h2 className="text-xl font-bold mb-6">Generate Report</h2>
            
            <div className="space-y-6">
              <div className="space-y-2">
                <Label>Report Type</Label>
                <Select value={reportType} onValueChange={setReportType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="loans">Loans Report</SelectItem>
                    <SelectItem value="members">Members Report</SelectItem>
                    <SelectItem value="fines">Fines Report</SelectItem>
                    <SelectItem value="books">Books Inventory</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {(reportType === "loans" || reportType === "fines") && (
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Date From</Label>
                    <Input
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Date To</Label>
                    <Input
                      type="date"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <Button 
                onClick={generateCSV} 
                disabled={isGenerating}
                className="w-full"
              >
                <FileDown className="h-4 w-4 mr-2" />
                {isGenerating ? "Generating..." : "Generate CSV Report"}
              </Button>
            </div>
          </Card>

          <div className="space-y-6">
            <Card className="card-elevated p-6">
              <FileSpreadsheet className="h-12 w-12 text-primary mb-4" />
              <h3 className="font-bold mb-2">CSV Export</h3>
              <p className="text-sm text-muted-foreground">
                Export data in CSV format compatible with Excel and Google Sheets
              </p>
            </Card>

            <Card className="card-elevated p-6">
              <FileText className="h-12 w-12 text-primary mb-4" />
              <h3 className="font-bold mb-2">Report Types</h3>
              <ul className="text-sm text-muted-foreground space-y-2">
                <li>• Loans history with member details</li>
                <li>• Member list with contact info</li>
                <li>• Fines paid and outstanding</li>
                <li>• Complete book inventory</li>
              </ul>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Reports;