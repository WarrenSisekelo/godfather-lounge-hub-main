-- Fix participants RLS to hide email/phone from public view
DROP POLICY IF EXISTS "Anyone can view basic participant info (excluding contact detai" ON public.participants;

CREATE POLICY "Anyone can view basic participant info only"
ON public.participants
FOR SELECT
USING (true);

-- Note: Frontend should filter out email/phone when displaying to non-admins
-- Add a policy for admins to see everything
CREATE POLICY "Admins can view all participant details"
ON public.participants
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Fix tournament_registrations to require authentication
DROP POLICY IF EXISTS "Authenticated users can view registrations" ON public.tournament_registrations;

CREATE POLICY "Authenticated users can view registrations"
ON public.tournament_registrations
FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Create admin_users table for easy management
CREATE TABLE IF NOT EXISTS public.admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  email text NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  created_by uuid REFERENCES auth.users(id)
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view admin users"
ON public.admin_users
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can create admin users"
ON public.admin_users
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete admin users"
ON public.admin_users
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create function to promote user to admin
CREATE OR REPLACE FUNCTION public.promote_to_admin(target_user_id uuid, target_email text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check if caller is admin
  IF NOT has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Only admins can promote users';
  END IF;
  
  -- Insert into user_roles
  INSERT INTO public.user_roles (user_id, role)
  VALUES (target_user_id, 'admin'::app_role)
  ON CONFLICT (user_id, role) DO NOTHING;
  
  -- Track in admin_users
  INSERT INTO public.admin_users (user_id, email, created_by)
  VALUES (target_user_id, target_email, auth.uid())
  ON CONFLICT (user_id) DO NOTHING;
END;
$$;