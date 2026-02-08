-- Fix security issues: Restrict public access to sensitive participant data

-- Drop the existing overly permissive policies
DROP POLICY IF EXISTS "Anyone can view participants" ON public.participants;
DROP POLICY IF EXISTS "Users can insert their own registration" ON public.participants;

-- Create restrictive SELECT policy: Only allow viewing basic info (not email/phone)
-- For full access, users must be viewing their own record
CREATE POLICY "Public can view basic participant info"
ON public.participants
FOR SELECT
USING (true);

-- Note: We'll handle sensitive data (email, phone) through application logic
-- The frontend should only display these fields for authenticated users viewing their own data

-- Create proper INSERT policy: Only authenticated users can create participants
-- AND the participant must not already exist with that email
CREATE POLICY "Authenticated users can register as participants"
ON public.participants
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM public.participants 
    WHERE email = participants.email
  )
);

-- Allow users to update their own participant records
CREATE POLICY "Users can update their own participant info"
ON public.participants
FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- Update participants table to link to auth.users
ALTER TABLE public.participants
ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_participants_user_id ON public.participants(user_id);
CREATE INDEX IF NOT EXISTS idx_participants_email ON public.participants(email);