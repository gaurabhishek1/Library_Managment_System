import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Settings, Save } from "lucide-react";
import Navbar from "@/components/Layout/Navbar";

const SystemSettings = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [settings, setSettings] = useState({
    loan_duration_days: 14,
    max_loans_per_member: 5,
    fine_per_day: 0.50,
    max_renewals: 2,
    reservation_hold_days: 3
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    checkAuth();
    fetchSettings();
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

    if (profile?.role !== "admin") {
      navigate("/dashboard");
      toast({ title: "Access denied", variant: "destructive" });
    }
  };

  const fetchSettings = async () => {
    const { data } = await supabase
      .from("settings")
      .select("*");

    if (data) {
      const settingsObj: any = {};
      data.forEach(item => {
        settingsObj[item.key] = item.value;
      });
      
      if (Object.keys(settingsObj).length > 0) {
        setSettings({
          loan_duration_days: settingsObj.loan_duration_days || 14,
          max_loans_per_member: settingsObj.max_loans_per_member || 5,
          fine_per_day: settingsObj.fine_per_day || 0.50,
          max_renewals: settingsObj.max_renewals || 2,
          reservation_hold_days: settingsObj.reservation_hold_days || 3
        });
      }
    }
  };

  const handleSave = async () => {
    setIsSaving(true);

    const updates = Object.entries(settings).map(([key, value]) => ({
      key,
      value
    }));

    for (const update of updates) {
      await supabase
        .from("settings")
        .upsert(update, { onConflict: "key" });
    }

    toast({ title: "Settings saved successfully" });
    setIsSaving(false);
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">System Settings</h1>
          <p className="text-muted-foreground">Configure library policies and rules</p>
        </div>

        <div className="max-w-2xl">
          <Card className="card-elevated p-6">
            <div className="flex items-center gap-2 mb-6">
              <Settings className="h-6 w-6 text-primary" />
              <h2 className="text-xl font-bold">Library Policies</h2>
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="loan_duration">Loan Duration (days)</Label>
                <Input
                  id="loan_duration"
                  type="number"
                  min="1"
                  value={settings.loan_duration_days}
                  onChange={(e) => setSettings({ ...settings, loan_duration_days: parseInt(e.target.value) })}
                />
                <p className="text-sm text-muted-foreground">
                  Default number of days a book can be borrowed
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="max_loans">Maximum Loans Per Member</Label>
                <Input
                  id="max_loans"
                  type="number"
                  min="1"
                  value={settings.max_loans_per_member}
                  onChange={(e) => setSettings({ ...settings, max_loans_per_member: parseInt(e.target.value) })}
                />
                <p className="text-sm text-muted-foreground">
                  Maximum number of books a member can borrow at once
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="fine_per_day">Fine Per Day ($)</Label>
                <Input
                  id="fine_per_day"
                  type="number"
                  step="0.01"
                  min="0"
                  value={settings.fine_per_day}
                  onChange={(e) => setSettings({ ...settings, fine_per_day: parseFloat(e.target.value) })}
                />
                <p className="text-sm text-muted-foreground">
                  Daily fine amount for overdue books
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="max_renewals">Maximum Renewals</Label>
                <Input
                  id="max_renewals"
                  type="number"
                  min="0"
                  value={settings.max_renewals}
                  onChange={(e) => setSettings({ ...settings, max_renewals: parseInt(e.target.value) })}
                />
                <p className="text-sm text-muted-foreground">
                  Number of times a loan can be renewed
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="hold_days">Reservation Hold Period (days)</Label>
                <Input
                  id="hold_days"
                  type="number"
                  min="1"
                  value={settings.reservation_hold_days}
                  onChange={(e) => setSettings({ ...settings, reservation_hold_days: parseInt(e.target.value) })}
                />
                <p className="text-sm text-muted-foreground">
                  Number of days to hold a reserved book before cancellation
                </p>
              </div>

              <Button 
                onClick={handleSave} 
                disabled={isSaving}
                className="w-full"
              >
                <Save className="h-4 w-4 mr-2" />
                {isSaving ? "Saving..." : "Save Settings"}
              </Button>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default SystemSettings;