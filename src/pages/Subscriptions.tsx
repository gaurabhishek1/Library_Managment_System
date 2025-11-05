import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Layout/Navbar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CreditCard, Check, Crown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";

const Subscriptions = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [member, setMember] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate("/auth");
      return;
    }
    setUser(user);
    
    const { data: memberData } = await supabase
      .from("members")
      .select("*")
      .eq("user_id", user.id)
      .single();
    
    setMember(memberData);
    setLoading(false);
  };

  const plans = [
    {
      name: "Basic",
      price: "Free",
      duration: "Forever",
      features: [
        "Borrow up to 3 books at a time",
        "2 week loan period",
        "Access to main collection",
        "Email notifications"
      ],
      color: "from-gold-400 to-gold-500"
    },
    {
      name: "Premium",
      price: "$9.99",
      duration: "per month",
      features: [
        "Borrow up to 10 books at a time",
        "4 week loan period",
        "Priority reservations",
        "Access to new releases",
        "No late fees for first week",
        "Digital resources access"
      ],
      color: "from-saffron-500 to-gold-600",
      popular: true
    },
    {
      name: "Platinum",
      price: "$19.99",
      duration: "per month",
      features: [
        "Unlimited borrowing",
        "8 week loan period",
        "Instant reservations",
        "Early access to new books",
        "No late fees",
        "Home delivery service",
        "Exclusive reading events",
        "Personal librarian"
      ],
      color: "from-indianBlue-500 to-indianBlue-600"
    }
  ];

  const handleSubscribe = (planName: string) => {
    toast({
      title: "Subscription Updated",
      description: `You have subscribed to the ${planName} plan!`,
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-6 py-24 text-center">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-6 py-24">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">Membership Plans</h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Choose the perfect plan for your reading journey
          </p>
          {member && (
            <div className="mt-4">
              <Badge variant="outline" className="text-lg px-4 py-2">
                Current Status: <span className="font-bold ml-2 text-primary">{member.status}</span>
              </Badge>
            </div>
          )}
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {plans.map((plan, index) => (
            <Card 
              key={index}
              className={`card-elevated p-8 relative ${plan.popular ? 'border-2 border-primary' : ''}`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <Badge className="bg-gradient-to-r from-saffron-500 to-gold-600 text-white px-4 py-1">
                    <Crown className="h-4 w-4 mr-1" />
                    Most Popular
                  </Badge>
                </div>
              )}
              
              <div className="text-center mb-6">
                <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
                <div className="mb-4">
                  <span className="text-4xl font-bold">{plan.price}</span>
                  {plan.duration !== "Forever" && (
                    <span className="text-muted-foreground ml-2">{plan.duration}</span>
                  )}
                </div>
              </div>

              <ul className="space-y-3 mb-8">
                {plan.features.map((feature, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                    <span className="text-sm">{feature}</span>
                  </li>
                ))}
              </ul>

              <Button 
                className={`w-full ${plan.popular ? 'btn-hero text-white' : ''}`}
                variant={plan.popular ? "default" : "outline"}
                onClick={() => handleSubscribe(plan.name)}
              >
                <CreditCard className="mr-2 h-4 w-4" />
                {plan.price === "Free" ? "Current Plan" : "Subscribe Now"}
              </Button>
            </Card>
          ))}
        </div>

        <div className="mt-16 text-center">
          <Card className="card-elevated p-8 max-w-2xl mx-auto">
            <h3 className="text-2xl font-bold mb-4">Need Help Choosing?</h3>
            <p className="text-muted-foreground mb-6">
              Our team is here to help you find the perfect membership plan for your reading habits.
            </p>
            <Button variant="outline">Contact Support</Button>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Subscriptions;