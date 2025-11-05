
-- Migration: 20251104105410

-- Migration: 20251104104323

-- Migration: 20251104103238

-- Migration: 20251104102159

-- Migration: 20251104101517
-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Create enums
CREATE TYPE app_role AS ENUM ('admin', 'librarian', 'member', 'guest');
CREATE TYPE copy_status AS ENUM ('available', 'on_loan', 'reserved', 'lost', 'maintenance');
CREATE TYPE loan_status AS ENUM ('active', 'returned', 'overdue', 'lost');
CREATE TYPE reservation_status AS ENUM ('waiting', 'ready', 'cancelled', 'expired');
CREATE TYPE transaction_type AS ENUM ('fine_payment', 'membership_fee', 'refund');
CREATE TYPE member_status AS ENUM ('active', 'suspended', 'expired');

-- Profiles table (extends auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role app_role NOT NULL DEFAULT 'member',
  profile_photo TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Branches table
CREATE TABLE public.branches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  address TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  contact TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Members table
CREATE TABLE public.members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  membership_id TEXT NOT NULL UNIQUE,
  member_since TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status member_status NOT NULL DEFAULT 'active',
  address TEXT,
  branch_id UUID REFERENCES public.branches(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Authors table
CREATE TABLE public.authors (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  bio TEXT,
  wiki_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Categories table
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  parent_id UUID REFERENCES public.categories(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Books table
CREATE TABLE public.books (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  isbn TEXT,
  title TEXT NOT NULL,
  subtitle TEXT,
  description TEXT,
  publisher TEXT,
  published_date DATE,
  language TEXT DEFAULT 'English',
  pages INTEGER,
  cover_url TEXT,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create full-text search index
CREATE INDEX books_search_idx ON public.books USING GIN (
  to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, ''))
);

-- Book authors junction table
CREATE TABLE public.book_authors (
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.authors(id) ON DELETE CASCADE,
  PRIMARY KEY (book_id, author_id)
);

-- Book categories junction table
CREATE TABLE public.book_categories (
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  PRIMARY KEY (book_id, category_id)
);

-- Copies table
CREATE TABLE public.copies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  barcode TEXT NOT NULL UNIQUE,
  copy_number INTEGER NOT NULL,
  branch_id UUID NOT NULL REFERENCES public.branches(id),
  condition TEXT,
  status copy_status NOT NULL DEFAULT 'available',
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Loans table
CREATE TABLE public.loans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  copy_id UUID NOT NULL REFERENCES public.copies(id),
  member_id UUID NOT NULL REFERENCES public.members(id),
  issued_by UUID NOT NULL REFERENCES public.profiles(id),
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  due_at TIMESTAMPTZ NOT NULL,
  returned_at TIMESTAMPTZ,
  returned_by UUID REFERENCES public.profiles(id),
  status loan_status NOT NULL DEFAULT 'active',
  fine_amount NUMERIC(10,2) DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Reservations table
CREATE TABLE public.reservations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  book_id UUID NOT NULL REFERENCES public.books(id),
  member_id UUID NOT NULL REFERENCES public.members(id),
  reserved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status reservation_status NOT NULL DEFAULT 'waiting',
  notify_sent BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Fines table
CREATE TABLE public.fines (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  member_id UUID NOT NULL REFERENCES public.members(id),
  loan_id UUID REFERENCES public.loans(id),
  amount NUMERIC(10,2) NOT NULL,
  paid BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Transactions table
CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type transaction_type NOT NULL,
  member_id UUID NOT NULL REFERENCES public.members(id),
  amount NUMERIC(10,2) NOT NULL,
  provider_id TEXT,
  provider_method TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Activity logs table
CREATE TABLE public.activity_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_id UUID REFERENCES public.profiles(id),
  action TEXT NOT NULL,
  meta JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Settings table
CREATE TABLE public.settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Files table
CREATE TABLE public.files (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  path TEXT NOT NULL,
  bucket TEXT NOT NULL,
  owner_id UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.authors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_authors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.copies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;

-- Create function to check user role
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = _user_id AND role = _role
  )
$$;

-- Create function to check if user is admin or librarian
CREATE OR REPLACE FUNCTION public.is_staff(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = _user_id AND role IN ('admin', 'librarian')
  )
$$;

-- RLS Policies for profiles
CREATE POLICY "Users can view their own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Staff can view all profiles" ON public.profiles
  FOR SELECT USING (public.is_staff(auth.uid()));

CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Admins can insert profiles" ON public.profiles
  FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for members
CREATE POLICY "Members can view their own data" ON public.members
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Staff can view all members" ON public.members
  FOR SELECT USING (public.is_staff(auth.uid()));

CREATE POLICY "Staff can manage members" ON public.members
  FOR ALL USING (public.is_staff(auth.uid()));

-- RLS Policies for branches
CREATE POLICY "Anyone can view branches" ON public.branches
  FOR SELECT USING (true);

CREATE POLICY "Staff can manage branches" ON public.branches
  FOR ALL USING (public.is_staff(auth.uid()));

-- RLS Policies for authors (public read, staff write)
CREATE POLICY "Anyone can view authors" ON public.authors
  FOR SELECT USING (true);

CREATE POLICY "Staff can manage authors" ON public.authors
  FOR ALL USING (public.is_staff(auth.uid()));

-- RLS Policies for categories (public read, staff write)
CREATE POLICY "Anyone can view categories" ON public.categories
  FOR SELECT USING (true);

CREATE POLICY "Staff can manage categories" ON public.categories
  FOR ALL USING (public.is_staff(auth.uid()));

-- RLS Policies for books (public read, staff write)
CREATE POLICY "Anyone can view books" ON public.books
  FOR SELECT USING (true);

CREATE POLICY "Staff can manage books" ON public.books
  FOR ALL USING (public.is_staff(auth.uid()));

-- RLS Policies for book_authors
CREATE POLICY "Anyone can view book authors" ON public.book_authors
  FOR SELECT USING (true);

CREATE POLICY "Staff can manage book authors" ON public.book_authors
  FOR ALL USING (public.is_staff(auth.uid()));

-- RLS Policies for book_categories
CREATE POLICY "Anyone can view book categories" ON public.book_categories
  FOR SELECT USING (true);

CREATE POLICY "Staff can manage book categories" ON public.book_categories
  FOR ALL USING (public.is_staff(auth.uid()));

-- RLS Policies for copies (public read, staff write)
CREATE POLICY "Anyone can view copies" ON public.copies
  FOR SELECT USING (true);

CREATE POLICY "Staff can manage copies" ON public.copies
  FOR ALL USING (public.is_staff(auth.uid()));

-- RLS Policies for loans
CREATE POLICY "Members can view their own loans" ON public.loans
  FOR SELECT USING (
    member_id IN (SELECT id FROM public.members WHERE user_id = auth.uid())
  );

CREATE POLICY "Staff can view all loans" ON public.loans
  FOR SELECT USING (public.is_staff(auth.uid()));

CREATE POLICY "Staff can manage loans" ON public.loans
  FOR ALL USING (public.is_staff(auth.uid()));

-- RLS Policies for reservations
CREATE POLICY "Members can view their own reservations" ON public.reservations
  FOR SELECT USING (
    member_id IN (SELECT id FROM public.members WHERE user_id = auth.uid())
  );

CREATE POLICY "Members can create reservations" ON public.reservations
  FOR INSERT WITH CHECK (
    member_id IN (SELECT id FROM public.members WHERE user_id = auth.uid())
  );

CREATE POLICY "Staff can view all reservations" ON public.reservations
  FOR SELECT USING (public.is_staff(auth.uid()));

CREATE POLICY "Staff can manage reservations" ON public.reservations
  FOR ALL USING (public.is_staff(auth.uid()));

-- RLS Policies for fines
CREATE POLICY "Members can view their own fines" ON public.fines
  FOR SELECT USING (
    member_id IN (SELECT id FROM public.members WHERE user_id = auth.uid())
  );

CREATE POLICY "Staff can view all fines" ON public.fines
  FOR SELECT USING (public.is_staff(auth.uid()));

CREATE POLICY "Staff can manage fines" ON public.fines
  FOR ALL USING (public.is_staff(auth.uid()));

-- RLS Policies for transactions
CREATE POLICY "Members can view their own transactions" ON public.transactions
  FOR SELECT USING (
    member_id IN (SELECT id FROM public.members WHERE user_id = auth.uid())
  );

CREATE POLICY "Members can create transactions" ON public.transactions
  FOR INSERT WITH CHECK (
    member_id IN (SELECT id FROM public.members WHERE user_id = auth.uid())
  );

CREATE POLICY "Staff can view all transactions" ON public.transactions
  FOR SELECT USING (public.is_staff(auth.uid()));

CREATE POLICY "Staff can manage transactions" ON public.transactions
  FOR ALL USING (public.is_staff(auth.uid()));

-- RLS Policies for activity_logs
CREATE POLICY "Staff can view activity logs" ON public.activity_logs
  FOR SELECT USING (public.is_staff(auth.uid()));

CREATE POLICY "Anyone can insert activity logs" ON public.activity_logs
  FOR INSERT WITH CHECK (true);

-- RLS Policies for settings
CREATE POLICY "Anyone can view settings" ON public.settings
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage settings" ON public.settings
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for files
CREATE POLICY "Users can view their own files" ON public.files
  FOR SELECT USING (owner_id = auth.uid());

CREATE POLICY "Staff can view all files" ON public.files
  FOR SELECT USING (public.is_staff(auth.uid()));

CREATE POLICY "Users can manage their own files" ON public.files
  FOR ALL USING (owner_id = auth.uid());

-- Create function to automatically create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
    COALESCE((NEW.raw_user_meta_data->>'role')::app_role, 'member')
  );
  RETURN NEW;
END;
$$;

-- Trigger to create profile on user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create function to update copy status when loaned
CREATE OR REPLACE FUNCTION public.update_copy_status_on_loan()
RETURNS TRIGGER
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.copies
    SET status = 'on_loan'
    WHERE id = NEW.copy_id;
  ELSIF TG_OP = 'UPDATE' AND NEW.status = 'returned' THEN
    UPDATE public.copies
    SET status = 'available'
    WHERE id = NEW.copy_id;
  END IF;
  RETURN NEW;
END;
$$;

-- Trigger to update copy status on loan
CREATE TRIGGER on_loan_status_change
  AFTER INSERT OR UPDATE ON public.loans
  FOR EACH ROW EXECUTE FUNCTION public.update_copy_status_on_loan();

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER
LANGUAGE PLPGSQL
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Trigger to update updated_at on profiles
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Trigger to update updated_at on books
CREATE TRIGGER update_books_updated_at
  BEFORE UPDATE ON public.books
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Enable realtime for key tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.loans;
ALTER PUBLICATION supabase_realtime ADD TABLE public.reservations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.activity_logs;

-- Insert default branch
INSERT INTO public.branches (name, address, timezone, contact)
VALUES ('Main Library', '123 Library Street, City, State 12345', 'America/New_York', '+1-555-0100');

-- Insert default settings
INSERT INTO public.settings (key, value) VALUES
  ('loan_duration_days', '14'),
  ('fine_per_day', '0.50'),
  ('max_loans_per_member', '5'),
  ('max_renewals', '2');

-- Insert sample categories
INSERT INTO public.categories (name, description) VALUES
  ('Fiction', 'Fictional literature including novels and short stories'),
  ('Non-Fiction', 'Factual books including biographies, history, and science'),
  ('Science & Technology', 'Books about science, technology, and innovation'),
  ('History', 'Historical accounts and analyses'),
  ('Biography', 'Life stories of notable individuals'),
  ('Children', 'Books for young readers'),
  ('Reference', 'Encyclopedias, dictionaries, and reference materials');




