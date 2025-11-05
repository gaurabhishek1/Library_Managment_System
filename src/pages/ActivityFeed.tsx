import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Layout/Navbar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, BookOpen, Users, DollarSign } from "lucide-react";

const ActivityFeed = () => {
  const [activities, setActivities] = useState<any[]>([]);

  useEffect(() => {
    fetchActivities();

    // Subscribe to realtime updates
    const channel = supabase
      .channel('activity_logs_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'activity_logs'
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setActivities(prev => [payload.new, ...prev].slice(0, 50));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchActivities = async () => {
    const { data } = await supabase
      .from("activity_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (data) {
      setActivities(data);
    }
  };

  const getActivityIcon = (action: string) => {
    if (action.includes("book") || action.includes("loan")) return BookOpen;
    if (action.includes("member") || action.includes("user")) return Users;
    if (action.includes("fine") || action.includes("payment")) return DollarSign;
    return Activity;
  };

  const getActivityBadge = (action: string) => {
    if (action.includes("create") || action.includes("add")) return "default";
    if (action.includes("update") || action.includes("edit")) return "outline";
    if (action.includes("delete") || action.includes("remove")) return "destructive";
    return "outline";
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-6 py-8">
        <div className="flex items-center gap-3 mb-8">
          <Activity className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Activity Feed</h1>
            <p className="text-muted-foreground">Real-time library activity updates</p>
          </div>
        </div>

        <div className="space-y-4 max-w-3xl">
          {activities.length === 0 ? (
            <Card className="p-8 text-center">
              <Activity className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground">No recent activity</p>
            </Card>
          ) : (
            activities.map((activity) => {
              const Icon = getActivityIcon(activity.action);
              return (
                <Card key={activity.id} className="card-elevated p-4 hover:shadow-lg transition-shadow">
                  <div className="flex items-start gap-4">
                    <div className="p-2 bg-primary/10 rounded-full">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <Badge variant={getActivityBadge(activity.action)}>
                          {activity.action}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          {new Date(activity.created_at).toLocaleTimeString()}
                        </span>
                      </div>
                      {activity.meta && (
                        <pre className="text-xs bg-muted p-2 rounded mt-2 overflow-x-auto">
                          {JSON.stringify(activity.meta, null, 2)}
                        </pre>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
};

export default ActivityFeed;