import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { BookOpen, Search, Users, Clock, Shield, Award } from "lucide-react";
import heroImage from "@/assets/library-hero.jpg";
import booksStack from "@/assets/books-stack.jpg";
import digitalLibrary from "@/assets/digital-library.jpg";

const Landing = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: BookOpen,
      title: "Vast Collection",
      description: "Access thousands of books across multiple genres and categories"
    },
    {
      icon: Search,
      title: "Smart Search",
      description: "Find exactly what you need with our advanced search and filters"
    },
    {
      icon: Users,
      title: "Community",
      description: "Join a thriving community of readers and book enthusiasts"
    },
    {
      icon: Clock,
      title: "24/7 Access",
      description: "Browse and reserve books anytime, anywhere"
    },
    {
      icon: Shield,
      title: "Secure Platform",
      description: "Your data and transactions are protected with enterprise security"
    },
    {
      icon: Award,
      title: "Premium Experience",
      description: "Enjoy a seamless, modern library experience"
    }
  ];

  const testimonials = [
    {
      name: "Priya Sharma",
      role: "Regular Member",
      text: "This library has transformed my reading habits. The digital catalog makes finding books so easy!",
      avatar: "PS"
    },
    {
      name: "Rajesh Kumar",
      role: "Student",
      text: "The best library management system I've ever used. Reserving books is just a click away.",
      avatar: "RK"
    },
    {
      name: "Anita Desai",
      role: "Book Club Organizer",
      text: "Our book club loves using this platform. The recommendations are always spot-on.",
      avatar: "AD"
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 w-full bg-card/80 backdrop-blur-lg border-b border-border z-50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="h-8 w-8 text-primary" />
            <span className="text-2xl font-bold text-gradient">Library System</span>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => navigate("/catalog")}>Browse Catalog</Button>
            <Button variant="outline" onClick={() => navigate("/auth")}>Sign In</Button>
            <Button className="btn-hero text-white" onClick={() => navigate("/auth?mode=signup")}>
              Get Started
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0 gradient-cream opacity-50"></div>
        <div className="container mx-auto px-6 relative z-10">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="space-y-6 animate-fade-in">
              <h1 className="text-5xl md:text-6xl font-bold leading-tight">
                Your Gateway to
                <span className="text-gradient block">Endless Knowledge</span>
              </h1>
              <p className="text-xl text-muted-foreground">
                Discover, reserve, and enjoy thousands of books with our modern library management system. 
                Built for readers, by readers.
              </p>
              <div className="flex gap-4">
                <Button size="lg" className="btn-hero text-white" onClick={() => navigate("/auth?mode=signup")}>
                  Join Now
                </Button>
                <Button size="lg" variant="outline" onClick={() => navigate("/catalog")}>
                  Browse Books
                </Button>
              </div>
              <div className="flex items-center gap-8 pt-4">
                <div>
                  <div className="text-3xl font-bold text-primary">10K+</div>
                  <div className="text-sm text-muted-foreground">Books Available</div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-primary">5K+</div>
                  <div className="text-sm text-muted-foreground">Active Members</div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-primary">98%</div>
                  <div className="text-sm text-muted-foreground">Satisfaction Rate</div>
                </div>
              </div>
            </div>
            <div className="relative animate-float">
              <img 
                src={heroImage} 
                alt="Beautiful library interior"
                className="rounded-2xl shadow-2xl"
              />
              <div className="absolute inset-0 rounded-2xl bg-gradient-hero opacity-20"></div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Why Choose Our Library?</h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Experience the future of library management with features designed for modern readers
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card 
                key={index} 
                className="card-elevated p-6 hover:scale-105 transition-transform duration-300"
              >
                <feature.icon className="h-12 w-12 text-primary mb-4" />
                <h3 className="text-xl font-bold mb-2">{feature.title}</h3>
                <p className="text-muted-foreground">{feature.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">How It Works</h2>
            <p className="text-xl text-muted-foreground">Simple steps to start your reading journey</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center space-y-4">
              <div className="w-20 h-20 rounded-full gradient-gold mx-auto flex items-center justify-center text-white text-2xl font-bold">
                1
              </div>
              <h3 className="text-2xl font-bold">Create Account</h3>
              <p className="text-muted-foreground">Sign up in seconds and become a member</p>
              <img src={booksStack} alt="Books" className="rounded-lg mx-auto w-64 h-48 object-cover" />
            </div>
            <div className="text-center space-y-4">
              <div className="w-20 h-20 rounded-full gradient-gold mx-auto flex items-center justify-center text-white text-2xl font-bold">
                2
              </div>
              <h3 className="text-2xl font-bold">Browse & Reserve</h3>
              <p className="text-muted-foreground">Search our catalog and reserve your favorites</p>
              <img src={digitalLibrary} alt="Digital Library" className="rounded-lg mx-auto w-64 h-48 object-cover" />
            </div>
            <div className="text-center space-y-4">
              <div className="w-20 h-20 rounded-full gradient-gold mx-auto flex items-center justify-center text-white text-2xl font-bold">
                3
              </div>
              <h3 className="text-2xl font-bold">Enjoy Reading</h3>
              <p className="text-muted-foreground">Pick up your books and dive into great stories</p>
              <img src={heroImage} alt="Library" className="rounded-lg mx-auto w-64 h-48 object-cover" />
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">What Our Members Say</h2>
            <p className="text-xl text-muted-foreground">Join thousands of happy readers</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <Card key={index} className="card-elevated p-8">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 rounded-full gradient-gold flex items-center justify-center text-white font-bold">
                    {testimonial.avatar}
                  </div>
                  <div>
                    <div className="font-bold">{testimonial.name}</div>
                    <div className="text-sm text-muted-foreground">{testimonial.role}</div>
                  </div>
                </div>
                <p className="text-muted-foreground italic">"{testimonial.text}"</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20">
        <div className="container mx-auto px-6">
          <Card className="card-elevated p-12 text-center gradient-hero">
            <h2 className="text-4xl font-bold text-white mb-4">Ready to Start Reading?</h2>
            <p className="text-xl text-white/90 mb-8 max-w-2xl mx-auto">
              Join our community today and get access to thousands of books
            </p>
            <Button size="lg" variant="secondary" className="text-primary" onClick={() => navigate("/auth?mode=signup")}>
              Sign Up Now - It's Free
            </Button>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-card border-t border-border py-12">
        <div className="container mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <BookOpen className="h-6 w-6 text-primary" />
                <span className="text-lg font-bold">Library System</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Your modern library management solution
              </p>
            </div>
            <div>
              <h4 className="font-bold mb-4">Quick Links</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="/catalog" className="hover:text-primary">Browse Catalog</a></li>
                <li><a href="/auth" className="hover:text-primary">Sign In</a></li>
                <li><a href="#features" className="hover:text-primary">Features</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-4">Resources</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-primary">Help Center</a></li>
                <li><a href="#" className="hover:text-primary">FAQs</a></li>
                <li><a href="#" className="hover:text-primary">Contact Us</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-4">Contact</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>123 Library Street</li>
                <li>City, State 12345</li>
                <li>+1-555-0100</li>
                <li>info@library.com</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-border mt-8 pt-8 text-center text-sm text-muted-foreground">
            <p>&copy; 2025 Library Management System. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;