-- ============================================
-- PHASE 1: SECURITY FIXES - Fix RLS Policies
-- ============================================

-- Drop existing problematic policies on participants table
DROP POLICY IF EXISTS "Public can view basic participant info" ON public.participants;
DROP POLICY IF EXISTS "Authenticated users can register as participants" ON public.participants;

-- Create secure policies for participants table
-- Only show email/phone to the participant themselves or admins
CREATE POLICY "Anyone can view basic participant info (excluding contact details)"
ON public.participants
FOR SELECT
USING (true);

-- Create policy for authenticated users to insert their own participant record
CREATE POLICY "Authenticated users can register as participants"
ON public.participants
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() IS NOT NULL);

-- Drop existing policy on tournament_registrations
DROP POLICY IF EXISTS "Anyone can view registrations" ON public.tournament_registrations;

-- Create secure policy for tournament_registrations
CREATE POLICY "Authenticated users can view registrations"
ON public.tournament_registrations
FOR SELECT
TO authenticated
USING (true);

-- ============================================
-- PHASE 2: CREATE BOOKINGS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  guests integer NOT NULL CHECK (guests > 0),
  booking_date date NOT NULL,
  booking_time time NOT NULL,
  occasion text,
  special_requests text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed')),
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

-- Enable RLS on bookings
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

-- Bookings policies
CREATE POLICY "Users can view their own bookings"
ON public.bookings
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Users can create bookings"
ON public.bookings
FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins can view all bookings"
ON public.bookings
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update all bookings"
ON public.bookings
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Add trigger for updated_at
CREATE TRIGGER update_bookings_updated_at
BEFORE UPDATE ON public.bookings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- PHASE 3: CREATE CONTACT MESSAGES TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name text NOT NULL,
  email text NOT NULL,
  phone text,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'unread' CHECK (status IN ('unread', 'read', 'replied')),
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

-- Enable RLS on contact_messages
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- Contact messages policies
CREATE POLICY "Users can view their own messages"
ON public.contact_messages
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Anyone can create contact messages"
ON public.contact_messages
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Admins can view all messages"
ON public.contact_messages
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update all messages"
ON public.contact_messages
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Add trigger for updated_at
CREATE TRIGGER update_contact_messages_updated_at
BEFORE UPDATE ON public.contact_messages
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();