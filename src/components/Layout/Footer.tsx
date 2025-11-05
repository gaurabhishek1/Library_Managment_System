import { BookOpen, Mail, Phone, MapPin, Facebook, Twitter, Instagram, Linkedin } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Footer = () => {
  const navigate = useNavigate();

  return (
    <footer className="bg-card border-t border-border mt-20">
      <div className="container mx-auto px-6 py-12">
        <div className="grid md:grid-cols-4 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <BookOpen className="h-8 w-8 text-primary" />
              <span className="text-xl font-bold text-gradient">Library System</span>
            </div>
            <p className="text-muted-foreground text-sm">
              Your gateway to endless knowledge. Modern library management system built for readers, by readers.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-bold mb-4">Quick Links</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button onClick={() => navigate("/catalog")} className="text-muted-foreground hover:text-primary transition-colors">
                  Browse Catalog
                </button>
              </li>
              <li>
                <button onClick={() => navigate("/faq")} className="text-muted-foreground hover:text-primary transition-colors">
                  FAQ
                </button>
              </li>
              <li>
                <button onClick={() => navigate("/activity")} className="text-muted-foreground hover:text-primary transition-colors">
                  Activity Feed
                </button>
              </li>
              <li>
                <button onClick={() => navigate("/auth")} className="text-muted-foreground hover:text-primary transition-colors">
                  Sign In
                </button>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-bold mb-4">Contact Us</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                <span>123 Main Street, New Delhi</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4" />
                <span>+91-11-12345678</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                <span>info@library.gov.in</span>
              </li>
            </ul>
          </div>

          {/* Social */}
          <div>
            <h3 className="font-bold mb-4">Follow Us</h3>
            <div className="flex gap-4">
              <button className="p-2 rounded-full bg-muted hover:bg-primary hover:text-white transition-colors">
                <Facebook className="h-5 w-5" />
              </button>
              <button className="p-2 rounded-full bg-muted hover:bg-primary hover:text-white transition-colors">
                <Twitter className="h-5 w-5" />
              </button>
              <button className="p-2 rounded-full bg-muted hover:bg-primary hover:text-white transition-colors">
                <Instagram className="h-5 w-5" />
              </button>
              <button className="p-2 rounded-full bg-muted hover:bg-primary hover:text-white transition-colors">
                <Linkedin className="h-5 w-5" />
              </button>
            </div>
            <p className="text-sm text-muted-foreground mt-4">
              Stay connected for updates and new arrivals
            </p>
          </div>
        </div>

        <div className="border-t border-border mt-8 pt-8 text-center text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} Library Management System. All rights reserved.</p>
          <p className="mt-2">Built with ❤️ for the community</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
