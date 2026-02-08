-- PHASE 3 CONTINUED: MOCK BOOKINGS & CONTACT MESSAGES

-- 3.4 Insert mock bookings
INSERT INTO public.bookings (name, email, phone, guests, booking_date, booking_time, occasion, special_requests, status) VALUES
('John Smith', 'john.smith@demo.com', '+27 82 111 2222', 4, CURRENT_DATE + INTERVAL '7 days', '19:00:00', 'Birthday', 'Corner booth preferred', 'confirmed'),
('Lisa Brown', 'lisa.brown@demo.com', '+27 83 222 3333', 6, CURRENT_DATE + INTERVAL '10 days', '20:00:00', 'Anniversary', 'Champagne on arrival', 'confirmed'),
('Peter Johnson', 'peter.j@demo.com', '+27 84 333 4444', 2, CURRENT_DATE + INTERVAL '3 days', '18:30:00', 'Date Night', null, 'pending'),
('Maria Garcia', 'maria.g@demo.com', '+27 71 444 5555', 8, CURRENT_DATE + INTERVAL '14 days', '19:30:00', 'Corporate Event', 'Private section needed', 'pending'),
('David Lee', 'david.lee@demo.com', '+27 72 555 6666', 4, CURRENT_DATE - INTERVAL '5 days', '20:00:00', 'Friends Gathering', null, 'completed'),
('Sophie Wilson', 'sophie.w@demo.com', '+27 73 666 7777', 3, CURRENT_DATE + INTERVAL '2 days', '19:00:00', 'Birthday', 'Cake service required', 'confirmed'),
('Tom Anderson', 'tom.a@demo.com', '+27 74 777 8888', 5, CURRENT_DATE + INTERVAL '21 days', '21:00:00', 'Celebration', null, 'pending'),
('Rachel Davis', 'rachel.d@demo.com', '+27 75 888 9999', 2, CURRENT_DATE + INTERVAL '5 days', '18:00:00', 'Date Night', 'Quiet table please', 'confirmed')
ON CONFLICT DO NOTHING;

-- 3.5 Insert mock contact messages
INSERT INTO public.contact_messages (name, email, phone, message, status) VALUES
('Alex Turner', 'alex.t@demo.com', '+27 82 123 0001', 'Hi, I would like to inquire about hosting a private event for 30 people. What are your packages?', 'unread'),
('Jennifer White', 'jennifer.w@demo.com', '+27 83 234 0002', 'Do you have vegetarian options on your menu? Planning to visit next week.', 'read'),
('Michael Brown', 'mike.b@demo.com', '+27 84 345 0003', 'I attended the October tournament and had an amazing time! When is the next one?', 'read'),
('Emily Johnson', 'emily.j@demo.com', null, 'Is there a dress code for weekend evenings? First time visitor.', 'unread'),
('Robert Martinez', 'robert.m@demo.com', '+27 71 456 0004', 'Can I book a table for the live DJ night next Saturday? Party of 6.', 'read'),
('Sarah Thompson', 'sarah.th@demo.com', '+27 72 567 0005', 'Are you hiring bartenders? I have 5 years experience in upscale venues.', 'unread')
ON CONFLICT DO NOTHING;

-- 3.6 Create some mock matches for the active tournament
DO $$
DECLARE
  active_tournament_id UUID;
  participant_ids UUID[];
BEGIN
  -- Get the active tournament
  SELECT id INTO active_tournament_id
  FROM public.tournaments
  WHERE status = 'active'
  LIMIT 1;
  
  IF active_tournament_id IS NOT NULL THEN
    -- Get 16 participants for the tournament
    SELECT ARRAY_AGG(id ORDER BY elo_rating DESC) INTO participant_ids
    FROM public.participants
    LIMIT 16;
    
    -- Round 1 matches (8 matches) - All completed
    FOR i IN 1..8 LOOP
      INSERT INTO public.matches (tournament_id, round, match_number, player1_id, player2_id, score1, score2, status, winner_id)
      VALUES (
        active_tournament_id,
        1,
        i,
        participant_ids[i*2-1],
        participant_ids[i*2],
        CASE WHEN random() > 0.5 THEN 5 ELSE 3 END,
        CASE WHEN random() > 0.5 THEN 3 ELSE 5 END,
        'completed',
        CASE WHEN random() > 0.5 THEN participant_ids[i*2-1] ELSE participant_ids[i*2] END
      )
      ON CONFLICT DO NOTHING;
    END LOOP;
    
    -- Round 2 matches (4 matches) - 2 completed, 2 in progress
    FOR i IN 1..4 LOOP
      INSERT INTO public.matches (tournament_id, round, match_number, player1_id, player2_id, score1, score2, status, winner_id)
      VALUES (
        active_tournament_id,
        2,
        i,
        participant_ids[i*2-1],
        participant_ids[i*2],
        CASE WHEN i <= 2 THEN (CASE WHEN random() > 0.5 THEN 5 ELSE 2 END) ELSE 2 END,
        CASE WHEN i <= 2 THEN (CASE WHEN random() > 0.5 THEN 2 ELSE 5 END) ELSE 1 END,
        CASE WHEN i <= 2 THEN 'completed' ELSE 'in_progress' END,
        CASE WHEN i <= 2 THEN (CASE WHEN random() > 0.5 THEN participant_ids[i*2-1] ELSE participant_ids[i*2] END) ELSE NULL END
      )
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;
END $$;