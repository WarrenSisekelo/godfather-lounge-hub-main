-- Enable realtime for notifications only (matches already enabled)
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- Set replica identity for realtime updates
ALTER TABLE public.notifications REPLICA IDENTITY FULL;