
# Next Phase: Production Readiness

This plan covers all remaining gaps and production preparation in a single implementation pass.

---

## Phase 1: Missing Routes and Admin Navigation

**Problem:** Three admin pages exist (`AdminBookingsManagement`, `AdminMessagesManagement`, `AdminGalleryManagement`) but have no routes in `App.tsx`. The Admin Dashboard also lacks navigation links to them.

**Changes:**
- Add 3 routes to `App.tsx`: `/admin/bookings`, `/admin/messages`, `/admin/gallery`
- Add navigation buttons in `AdminDashboard.tsx` for Bookings, Messages, and Gallery management
- Fix the "Back to Dashboard" links in those admin pages (they navigate to `/admin` which doesn't exist -- should be `/admin/dashboard`)

---

## Phase 2: Notification Center in Navbar

**Problem:** The `NotificationCenter` component is fully built with real-time subscription support, but is not used anywhere.

**Changes:**
- Import and render `NotificationCenter` in `Navbar.tsx` next to the Dashboard button (only shown when user is logged in)

---

## Phase 3: Profile Editing on User Dashboard

**Problem:** The User Dashboard shows profile info in read-only mode. Users cannot edit their name, phone, or nickname.

**Changes:**
- Add an "Edit Profile" toggle button to the profile card in `UserDashboard.tsx`
- When editing, show input fields for name, phone, and nickname
- Save updates to the `profiles` table and show a success toast

---

## Phase 4: Enable Realtime for Matches Table

**Problem:** The `TournamentBracket.tsx` page subscribes to real-time match updates, but the `matches` table has not been added to the realtime publication.

**Changes:**
- Run a database migration: `ALTER PUBLICATION supabase_realtime ADD TABLE public.matches;`

---

## Phase 5: Production Hardening

Several small fixes to make the app production-ready:

1. **Fix admin page back links** -- all three admin sub-pages navigate to `/admin` instead of `/admin/dashboard`
2. **Add error boundaries** -- create a simple `ErrorBoundary` component and wrap the main app routes
3. **Add proper page titles** -- use `document.title` in key pages for better SEO and browser tab labels
4. **Add a loading state to the Home page** hero section for the background image
5. **Remove console.log statements** from production code paths (edge functions can keep them for debugging)

---

## Technical Details

### Files to Create
- `src/components/ErrorBoundary.tsx` -- React error boundary with fallback UI

### Files to Modify
- `src/App.tsx` -- Add 3 admin routes, wrap routes in ErrorBoundary
- `src/components/Navbar.tsx` -- Add NotificationCenter for logged-in users
- `src/pages/UserDashboard.tsx` -- Add profile editing form with save functionality
- `src/pages/AdminDashboard.tsx` -- Add nav buttons for bookings/messages/gallery management
- `src/pages/AdminBookingsManagement.tsx` -- Fix back link to `/admin/dashboard`
- `src/pages/AdminMessagesManagement.tsx` -- Fix back link to `/admin/dashboard`
- `src/pages/AdminGalleryManagement.tsx` -- Fix back link to `/admin/dashboard`

### Database Migration
```sql
ALTER PUBLICATION supabase_realtime ADD TABLE public.matches;
```

### Summary of Deliverables
- 3 missing admin routes wired up
- Admin Dashboard gets full navigation to all sub-pages
- Notification bell appears in navbar for logged-in users
- Users can edit their profile (name, phone, nickname)
- Real-time match updates work end-to-end
- Error boundary catches crashes gracefully
- Back navigation fixed across admin pages
