import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { BookOpen, Users, DollarSign, Clock, TrendingUp, TrendingDown } from "lucide-react";
import Navbar from "@/components/Layout/Navbar";
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

const COLORS = ["#d4af37", "#ff9933", "#138808", "#000080", "#ca8a04", "#ff8800"];

const Analytics = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [stats, setStats] = useState({
    totalBooks: 0,
    totalMembers: 0,
    activeLoans: 0,
    overdueLoans: 0,
    totalFines: 0,
    finesCollected: 0
  });
  const [loansOverTime, setLoansOverTime] = useState<any[]>([]);
  const [popularBooks, setPopularBooks] = useState<any[]>([]);
  const [categoryDistribution, setCategoryDistribution] = useState<any[]>([]);

  useEffect(() => {
    checkAuth();
    fetchAnalytics();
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

  const fetchAnalytics = async () => {
    // Fetch overall stats
    const { data: books } = await supabase.from("books").select("id", { count: "exact" });
    const { data: members } = await supabase.from("members").select("id", { count: "exact" });
    const { data: activeLoans } = await supabase.from("loans").select("id", { count: "exact" }).eq("status", "active");
    const { data: overdueLoans } = await supabase.from("loans").select("id", { count: "exact" }).eq("status", "overdue");
    const { data: allFines } = await supabase.from("fines").select("amount, paid");
    
    const totalFines = allFines?.reduce((sum, fine) => sum + Number(fine.amount), 0) || 0;
    const finesCollected = allFines?.filter(f => f.paid).reduce((sum, fine) => sum + Number(fine.amount), 0) || 0;

    setStats({
      totalBooks: books?.length || 0,
      totalMembers: members?.length || 0,
      activeLoans: activeLoans?.length || 0,
      overdueLoans: overdueLoans?.length || 0,
      totalFines,
      finesCollected
    });

    // Fetch loans over time (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    
    const { data: loansData } = await supabase
      .from("loans")
      .select("issued_at")
      .gte("issued_at", sixMonthsAgo.toISOString());

    const loansByMonth: any = {};
    loansData?.forEach(loan => {
      const month = new Date(loan.issued_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      loansByMonth[month] = (loansByMonth[month] || 0) + 1;
    });

    setLoansOverTime(
      Object.entries(loansByMonth).map(([month, count]) => ({ month, loans: count }))
    );

    // Fetch popular books
    const { data: popularBooksData } = await supabase
      .from("loans")
      .select("copy_id, copies(book_id, books(title))")
      .limit(100);

    const bookCounts: any = {};
    popularBooksData?.forEach((loan: any) => {
      const bookTitle = loan.copies?.books?.title;
      if (bookTitle) {
        bookCounts[bookTitle] = (bookCounts[bookTitle] || 0) + 1;
      }
    });

    const topBooks = Object.entries(bookCounts)
      .sort(([, a]: any, [, b]: any) => b - a)
      .slice(0, 10)
      .map(([title, count]) => ({ title, loans: count }));

    setPopularBooks(topBooks);

    // Fetch category distribution
    const { data: categoriesData } = await supabase
      .from("book_categories")
      .select("category_id, categories(name)");

    const categoryCounts: any = {};
    categoriesData?.forEach((item: any) => {
      const categoryName = item.categories?.name;
      if (categoryName) {
        categoryCounts[categoryName] = (categoryCounts[categoryName] || 0) + 1;
      }
    });

    setCategoryDistribution(
      Object.entries(categoryCounts).map(([name, value]) => ({ name, value }))
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Analytics Dashboard</h1>
          <p className="text-muted-foreground">Library performance and insights</p>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <Card className="card-elevated p-6">
            <div className="flex items-center justify-between mb-2">
              <BookOpen className="h-8 w-8 text-primary" />
              <TrendingUp className="h-5 w-5 text-green-500" />
            </div>
            <div className="text-2xl font-bold">{stats.totalBooks}</div>
            <div className="text-sm text-muted-foreground">Total Books</div>
          </Card>

          <Card className="card-elevated p-6">
            <div className="flex items-center justify-between mb-2">
              <Users className="h-8 w-8 text-primary" />
              <TrendingUp className="h-5 w-5 text-green-500" />
            </div>
            <div className="text-2xl font-bold">{stats.totalMembers}</div>
            <div className="text-sm text-muted-foreground">Active Members</div>
          </Card>

          <Card className="card-elevated p-6">
            <div className="flex items-center justify-between mb-2">
              <Clock className="h-8 w-8 text-primary" />
              <span className="text-sm font-medium">{stats.activeLoans} active</span>
            </div>
            <div className="text-2xl font-bold">{stats.overdueLoans}</div>
            <div className="text-sm text-muted-foreground">Overdue Loans</div>
          </Card>

          <Card className="card-elevated p-6">
            <div className="flex items-center justify-between mb-2">
              <DollarSign className="h-8 w-8 text-primary" />
              <span className="text-sm font-medium">${stats.finesCollected.toFixed(2)} collected</span>
            </div>
            <div className="text-2xl font-bold">${stats.totalFines.toFixed(2)}</div>
            <div className="text-sm text-muted-foreground">Total Fines</div>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid lg:grid-cols-2 gap-6 mb-8">
          <Card className="card-elevated p-6">
            <h2 className="text-xl font-bold mb-4">Loans Over Time</h2>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={loansOverTime}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="loans" stroke="#d4af37" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </Card>

          <Card className="card-elevated p-6">
            <h2 className="text-xl font-bold mb-4">Category Distribution</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={categoryDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => entry.name}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {categoryDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </div>

        <Card className="card-elevated p-6">
          <h2 className="text-xl font-bold mb-4">Top 10 Most Borrowed Books</h2>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={popularBooks} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis dataKey="title" type="category" width={200} />
              <Tooltip />
              <Legend />
              <Bar dataKey="loans" fill="#d4af37" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </main>
    </div>
  );
};

export default Analytics;