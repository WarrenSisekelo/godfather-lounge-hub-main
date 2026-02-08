# Demo Setup Instructions

## ✅ What's Been Implemented

### Phase 1: Security Fixes ✓
- Fixed RLS policies on `participants` table (email/phone now protected)
- Removed user access to view their own contact messages (admin-only)
- Added admin policy for profiles table
- Fixed `participant_stats` view (removed SECURITY DEFINER)
- Configured auth to auto-confirm emails

### Phase 2: Admin User Setup ✓
- Created `setup_first_admin(email)` function for easy admin creation

### Phase 3: Mock Data ✓
- **20 Mock Participants** with realistic ELO ratings, stats, and nicknames
- **4 Tournaments**:
  - 2 Completed (Summer Championship, October Showdown)
  - 1 Active (November Masters) with live matches in progress
  - 1 Upcoming (December Grand Final) with 12 registered + 3 waitlisted
- **Tournament Registrations** for upcoming tournament
- **Mock Matches** for active tournament (Round 1 complete, Round 2 in progress)
- **8 Mock Bookings** (mix of pending/confirmed/completed)
- **6 Mock Contact Messages** (mix of read/unread)

### Phase 4: Contact Information ✓
- Updated Footer: `+27 21 555 0123`, `123 Long Street, Cape Town, 8001`
- Updated Contact Page: Full address and phone
- Updated About Page: Complete location details

---

## 🔐 Creating Your First Admin User

### Step 1: Sign Up
1. Go to `/auth` page
2. Create a new account with your email (e.g., `admin@godfatherlounge.com`)
3. Sign in with your new account

### Step 2: Grant Admin Access
You need to manually run this SQL query in your backend to make yourself an admin:

```sql
SELECT public.setup_first_admin('your-email@example.com');
```

**To run this query:**
1. Open Lovable Cloud backend (click "View Backend" button below)
2. Go to SQL Editor
3. Run the command above with your actual email
4. You should see: `SUCCESS: Admin role granted to your-email@example.com`
5. Log out and log back in to activate admin permissions

---

## ⚠️ Remaining Manual Tasks

### Enable Leaked Password Protection
**This requires manual configuration in Lovable Cloud:**
1. Open Lovable Cloud backend
2. Navigate to **Authentication** → **Settings**
3. Find "Leaked Password Protection"
4. Toggle it **ON**

This helps prevent users from using passwords that have been exposed in data breaches.

---

## 📊 Demo Data Overview

### Mock Participants (Top 5 by ELO)
1. **Marcus Johnson** "The Shark" - ELO: 1450
2. **Sarah Williams** "Queen S" - ELO: 1420
3. **Matthew Wilson** "The Hammer" - ELO: 1420
4. **Daniel Kim** "The Sniper" - ELO: 1400
5. **Charlotte Davis** "Charlie D" - ELO: 1390

### Active Tournament: November Masters
- **Status**: In Progress (tomorrow)
- **Round 1**: All 8 matches completed
- **Round 2**: 2 matches completed, 2 in progress
- Great for demonstrating live scoring features!

### Upcoming Tournament: December Grand Final
- **Status**: Accepting registrations
- **Date**: 29 days from now
- **Spots**: 12/32 filled, 3 on waitlist
- Perfect for demo'ing registration flow

### Mock Bookings
- 5 upcoming bookings (3 confirmed, 2 pending)
- 1 completed booking
- Various party sizes (2-8 guests)
- Mix of occasions (Birthday, Anniversary, Corporate)

---

## 🎯 What You Can Demo

### For Clients (Public)
✅ Browse tournaments and view stats  
✅ View leaderboard with ELO rankings  
✅ Register for upcoming tournament  
✅ See active tournament with live matches  
✅ Book a table for events  
✅ Submit contact form  
✅ View gallery (once you upload photos)  

### For Admins (After Login)
✅ Manage bookings (approve/decline)  
✅ View and respond to contact messages  
✅ Create new tournaments  
✅ Manage matches and scoring  
✅ Upload tournament photos  
✅ View all participant data  
✅ Promote users to admin  

---

## 🚀 Next Steps for Full Production

1. **Upload Real Tournament Photos** via Admin Gallery Management
2. **Enable Leaked Password Protection** (manual step above)
3. **Configure Twilio** (optional, for SMS notifications)
4. **Update Menu Items** (currently placeholder)
5. **Add Real Events** to Events page
6. **Test Mobile Experience** thoroughly
7. **Set Up Analytics** tracking

---

## 📝 Notes

- All demo emails use `@demo.com` domain
- Phone numbers are South African format (+27)
- Contact info: `+27 21 555 0123` (demo number)
- Address: `123 Long Street, Cape Town, 8001`
- Auto-confirm email is enabled (no verification needed for signups)

---

## 🐛 If Something Doesn't Work

1. **Can't see admin features?** → Run the `setup_first_admin` SQL function
2. **Can't view participants?** → Make sure you're logged in
3. **Matches not showing?** → Check if tournament status is 'active'
4. **Bookings not visible?** → Only admins can see all bookings

---

Good luck with your client demo! 🎉
