# ShiftLink Comprehensive Test Plan

**Version:** 4.0.0  
**Last Updated:** January 2026  
**Platform:** ShiftLink - Gig Work Marketplace  
**Total Test Cases:** 150+

---

## Table of Contents

1. [Test Environment Setup](#test-environment-setup)
2. [Phase 1: Public Pages](#phase-1-public-pages)
3. [Phase 2: Authentication](#phase-2-authentication)
4. [Phase 3: Worker Features](#phase-3-worker-features)
5. [Phase 4: Employer Features](#phase-4-employer-features)
6. [Phase 5: Admin Features](#phase-5-admin-features)
7. [Phase 6: Super Admin Features](#phase-6-super-admin-features)
8. [Phase 7: Payments & Stripe](#phase-7-payments--stripe)
9. [Phase 8: Real-time & Notifications](#phase-8-real-time--notifications)
10. [Phase 9: Maps & Location](#phase-9-maps--location)
11. [Phase 10: Security & RBAC](#phase-10-security--rbac)

---

## Test Environment Setup

### Test User Accounts

| Role | Email | Password |
|------|-------|----------|
| Super Admin | dan.egwuonwu@gmail.com | Admin123# |
| Admin | daniel.egwuonwu@torontomu.ca | Admin123# |
| Employer | aston@astonadvisory.com | Admin123# |
| Worker | promiseegwuonwu1@gmail.com | Admin123# |

### Prerequisites
- Modern browser (Chrome, Firefox, Safari, Edge)
- Stable internet connection
- Base URL: `https://shiftlink.lovable.app/`

---

## Phase 1: Public Pages

### PUB-01: Landing page loads

1. Open browser and navigate to `https://shiftlink.lovable.app/`

2. Wait for page to fully load

3. **Verify**: Hero section with headline is visible

4. **Verify**: Feature cards are displayed

5. **Verify**: "Get Started" CTA button is visible

6. **Verify**: Navigation menu shows Home, How It Works, Pricing, Sign In links

7. **Result**: ✅ Pass if all elements render | ❌ Fail if blank or error

---

### PUB-02: Navigation menu works

1. On the landing page, locate the top navigation bar

2. Click "How It Works" link

3. **Verify**: Page navigates to `/how-it-works`

4. Click "Pricing" link

5. **Verify**: Page navigates to `/pricing`

6. Click "About" link

7. **Verify**: Page navigates to `/about`

8. **Result**: ✅ Pass if all navigation links work | ❌ Fail if any link broken

---

### PUB-03: How It Works page

1. Navigate to `/how-it-works`

2. Wait for page to load

3. **Verify**: Step-by-step process is displayed

4. **Verify**: Worker and Employer sections are visible

5. **Verify**: CTA buttons are present

6. **Result**: ✅ Pass if content renders | ❌ Fail if blank or error

---

### PUB-04: Pricing page

1. Navigate to `/pricing`

2. Wait for page to load

3. **Verify**: Pricing tiers are displayed

4. **Verify**: Features list is visible for each tier

5. **Verify**: CTA buttons are present

6. **Result**: ✅ Pass if pricing info renders | ❌ Fail if blank or error

---

### PUB-05: FAQ page

1. Navigate to `/faq`

2. Wait for page to load

3. **Verify**: FAQ accordion sections are visible

4. Click on a question to expand

5. **Verify**: Answer expands and is readable

6. Click again to collapse

7. **Verify**: Answer collapses

8. **Result**: ✅ Pass if accordion works | ❌ Fail if interaction broken

---

### PUB-06: Contact page

1. Navigate to `/contact`

2. Wait for page to load

3. **Verify**: Contact form is displayed

4. **Verify**: Form contains Name, Email, Message fields

5. **Verify**: Submit button is visible

6. **Result**: ✅ Pass if form renders | ❌ Fail if form missing

---

### PUB-07: Footer links

1. Scroll to bottom of any public page

2. **Verify**: Footer is visible with links

3. Click "Privacy Policy" link

4. **Verify**: Navigates to `/privacy`

5. Click "Terms of Service" link

6. **Verify**: Navigates to `/terms`

7. **Result**: ✅ Pass if footer links work | ❌ Fail if links broken

---

## Phase 2: Authentication

### AUTH-01: Worker signup

1. Navigate to `/auth?mode=signup`

2. **Verify**: Signup form displays with Email, Password, First Name, Last Name fields

3. Enter email: `testworker@example.com`

4. Enter password: `TestPass123`

5. Enter first name: `Test`

6. Enter last name: `Worker`

7. Select "Worker" role

8. Click "Sign Up" button

9. **Verify**: Loading spinner appears during submission

10. **Verify**: Success toast appears

11. **Verify**: Redirected to `/worker` dashboard

12. **Result**: ✅ Pass if account created and redirected | ❌ Fail if error or no redirect

---

### AUTH-02: Employer signup

1. Navigate to `/auth?mode=signup`

2. **Verify**: Signup form displays

3. Enter email: `testemployer@example.com`

4. Enter password: `TestPass123`

5. Enter first name: `Test`

6. Enter last name: `Employer`

7. Select "Employer" role

8. **Verify**: Company Name field appears

9. Enter company name: `Test Corp Ltd`

10. Click "Sign Up" button

11. **Verify**: Success toast appears

12. **Verify**: Redirected to `/employer` dashboard

13. **Result**: ✅ Pass if account created | ❌ Fail if error

---

### AUTH-03: Signup with existing email

1. Navigate to `/auth?mode=signup`

2. Enter email: `promiseegwuonwu1@gmail.com` (already registered)

3. Fill in all other required fields with valid data

4. Click "Sign Up" button

5. **Verify**: Error message appears: "User already registered" or similar

6. **Verify**: User remains on signup page

7. **Result**: ✅ Pass if error shown | ❌ Fail if account created anyway

---

### AUTH-04: Signup with invalid email

1. Navigate to `/auth?mode=signup`

2. Enter invalid email format: `test@` or `testexample.com`

3. **Verify**: Validation error shows: "Please enter a valid email"

4. Try to submit the form

5. **Verify**: Form submission is prevented

6. **Result**: ✅ Pass if validation blocks submit | ❌ Fail if invalid email accepted

---

### AUTH-05: Signup with weak password

1. Navigate to `/auth?mode=signup`

2. Enter password with less than 6 characters: `12345`

3. **Verify**: Validation error shows for password

4. Try to submit the form

5. **Verify**: Form submission is prevented

6. **Result**: ✅ Pass if validation blocks submit | ❌ Fail if weak password accepted

---

### AUTH-06: Worker login

1. Navigate to `/auth?mode=login`

2. **Verify**: Login form displays with Email and Password fields

3. Enter email: `promiseegwuonwu1@gmail.com`

4. Enter password: `Admin123#`

5. Click "Sign In" button

6. **Verify**: Loading spinner appears

7. **Verify**: Success toast appears

8. **Verify**: Redirected to `/worker` dashboard

9. **Verify**: Dashboard shows welcome message and stats

10. **Result**: ✅ Pass if logged in and redirected | ❌ Fail if error or wrong redirect

---

### AUTH-07: Employer login

1. Navigate to `/auth?mode=login`

2. Enter email: `aston@astonadvisory.com`

3. Enter password: `Admin123#`

4. Click "Sign In" button

5. **Verify**: Redirected to `/employer` dashboard

6. **Verify**: Dashboard shows company stats and active shifts

7. **Result**: ✅ Pass if logged in | ❌ Fail if error

---

### AUTH-08: Admin login

1. Navigate to `/admin/login`

2. **Verify**: Admin login form displays (separate from regular login)

3. Enter email: `daniel.egwuonwu@torontomu.ca`

4. Enter password: `Admin123#`

5. Click "Sign In" button

6. **Verify**: Redirected to `/admin` dashboard

7. **Verify**: Admin sidebar visible with Dashboard, Users, Shifts, etc.

8. **Result**: ✅ Pass if admin access granted | ❌ Fail if error

---

### AUTH-09: Super Admin login

1. Navigate to `/admin/login`

2. Enter email: `dan.egwuonwu@gmail.com`

3. Enter password: `Admin123#`

4. Click "Sign In" button

5. **Verify**: Redirected to `/admin` dashboard

6. **Verify**: Sidebar shows "Admin Management" option (super_admin only)

7. **Result**: ✅ Pass if super admin access | ❌ Fail if missing exclusive features

---

### AUTH-10: Login with wrong password

1. Navigate to `/auth?mode=login`

2. Enter email: `promiseegwuonwu1@gmail.com`

3. Enter incorrect password: `WrongPassword123`

4. Click "Sign In" button

5. **Verify**: Error message: "Invalid login credentials"

6. **Verify**: User remains on login page

7. **Result**: ✅ Pass if error shown | ❌ Fail if logged in anyway

---

### AUTH-11: Login with non-existent email

1. Navigate to `/auth?mode=login`

2. Enter email: `doesnotexist@example.com`

3. Enter any password

4. Click "Sign In" button

5. **Verify**: Error message: "Invalid login credentials"

6. **Result**: ✅ Pass if error shown | ❌ Fail if no error

---

### AUTH-12: Logout functionality

1. Login as any user (worker, employer, or admin)

2. Click on profile avatar/name in navigation

3. **Verify**: Dropdown menu appears

4. Click "Logout" or "Sign Out"

5. **Verify**: Redirected to home page `/`

6. Try to navigate directly to `/worker`

7. **Verify**: Redirected to `/auth` login page

8. **Result**: ✅ Pass if session cleared | ❌ Fail if still logged in

---

### AUTH-13: Password reset request

1. Navigate to `/auth?mode=login`

2. Click "Forgot Password?" link

3. **Verify**: Navigates to `/forgot-password`

4. Enter email: `promiseegwuonwu1@gmail.com`

5. Click "Send Reset Link" button

6. **Verify**: Success message: "Password reset email sent"

7. **Result**: ✅ Pass if email sent confirmation | ❌ Fail if error

---

### AUTH-14: Admin login denied for non-admin

1. Navigate to `/admin/login`

2. Enter worker email: `promiseegwuonwu1@gmail.com`

3. Enter password: `Admin123#`

4. Click "Sign In" button

5. **Verify**: Error: "Unauthorized - Admin access required" or similar

6. **Verify**: User NOT redirected to admin dashboard

7. **Result**: ✅ Pass if access denied | ❌ Fail if admin access granted

---

## Phase 3: Worker Features

### WRK-01: Worker dashboard loads

1. Login as worker: `promiseegwuonwu1@gmail.com` / `Admin123#`

2. **Verify**: Redirected to `/worker`

3. **Verify**: Stats cards visible (Total Earnings, Completed Shifts, Pending Applications)

4. **Verify**: "Today's Shift" widget is visible

5. **Verify**: "My Applications" section is visible

6. **Verify**: Quick actions buttons visible (Find Shifts, View Schedule)

7. **Verify**: Sidebar navigation shows all worker menu items

8. **Result**: ✅ Pass if dashboard renders completely | ❌ Fail if sections missing

---

### WRK-02: Find shifts page

1. From worker dashboard, click "Find Shifts" in sidebar

2. **Verify**: Navigates to `/worker/shifts`

3. **Verify**: Shift grid/list displays with available shifts

4. **Verify**: Filter panel visible on left with location, skills, date, pay rate filters

5. **Verify**: Map/List toggle button is available

6. **Result**: ✅ Pass if shifts display | ❌ Fail if page blank

---

### WRK-03: Filter shifts by location

1. On Find Shifts page, locate location filter

2. Click on location input field

3. Type a city: `Toronto`

4. **Verify**: Autocomplete suggestions appear from Mapbox

5. Select a suggestion from dropdown

6. Adjust radius slider to 25 miles

7. **Verify**: Shift list updates to show only nearby shifts

8. **Result**: ✅ Pass if filtering works | ❌ Fail if no filter effect

---

### WRK-04: Filter shifts by skills

1. On Find Shifts page, locate skills filter

2. Click on a skill checkbox (e.g., "Customer Service")

3. **Verify**: Checkbox becomes checked

4. **Verify**: Shift list updates to show matching shifts

5. Uncheck the skill

6. **Verify**: All shifts reappear

7. **Result**: ✅ Pass if filter toggles correctly | ❌ Fail if no effect

---

### WRK-05: View shift details

1. On Find Shifts page, locate a shift card

2. Click on the shift card

3. **Verify**: Shift details sheet/modal opens

4. **Verify**: Details include: Title, Company, Date/Time, Address, Description, Hourly rate, Skills required

5. **Verify**: "Apply" button is visible

6. Click outside the sheet or X button

7. **Verify**: Sheet closes

8. **Result**: ✅ Pass if details display | ❌ Fail if sheet broken

---

### WRK-06: Apply to shift

1. Open details for a shift not yet applied to

2. **Verify**: "Apply" button is enabled

3. Click "Apply" button

4. **Verify**: Application modal opens with optional message field

5. Enter message: `I have 5 years experience`

6. Click "Submit Application"

7. **Verify**: Loading indicator appears

8. **Verify**: Success toast: "Application submitted successfully"

9. **Verify**: Button now shows "Applied" or is disabled

10. **Result**: ✅ Pass if application submitted | ❌ Fail if error

---

### WRK-07: Cannot apply to same shift twice

1. Find a shift you already applied to

2. Open shift details

3. **Verify**: Apply button shows "Applied" or is disabled

4. Attempt to click it

5. **Verify**: No duplicate application is submitted

6. **Result**: ✅ Pass if prevented | ❌ Fail if duplicate created

---

### WRK-08: View shifts on map

1. On Find Shifts page, click "Map" toggle button

2. **Verify**: Map view displays with shift markers

3. Click on a marker

4. **Verify**: Shift info popup appears

5. Click on popup

6. **Verify**: Shift details sheet opens

7. **Result**: ✅ Pass if map works | ❌ Fail if map broken

---

### WRK-09: Schedule page

1. Click "Schedule" in sidebar

2. **Verify**: Navigates to `/worker/schedule`

3. **Verify**: Calendar view displays

4. **Verify**: Approved shifts appear on calendar

5. Click on a shift event

6. **Verify**: Shift details display

7. **Result**: ✅ Pass if calendar works | ❌ Fail if blank

---

### WRK-10: Earnings page

1. Click "Earnings" in sidebar

2. **Verify**: Navigates to `/worker/earnings`

3. **Verify**: Earnings summary displays (Total, Pending, Paid)

4. **Verify**: Earnings chart/graph is visible

5. **Verify**: Transaction history list is visible

6. **Result**: ✅ Pass if earnings display | ❌ Fail if blank

---

### WRK-11: Payments page

1. Click "Payments" in sidebar

2. **Verify**: Navigates to `/worker/payments`

3. **Verify**: Payment history displays

4. **Verify**: Stripe Connect status is shown

5. **Result**: ✅ Pass if payments page loads | ❌ Fail if error

---

### WRK-12: Profile page

1. Click "Profile" in sidebar

2. **Verify**: Navigates to `/worker/profile`

3. **Verify**: Profile form displays with current info

4. **Verify**: Skills section is visible

5. **Verify**: Certifications section is visible

6. Update a field (e.g., phone number)

7. Click "Save" button

8. **Verify**: Success toast appears

9. **Result**: ✅ Pass if profile updates | ❌ Fail if save fails

---

### WRK-13: Verification page

1. Click "Verification" in sidebar

2. **Verify**: Navigates to `/worker/verification`

3. **Verify**: Verification status displays

4. **Verify**: Steps for ID upload and background check are shown

5. **Result**: ✅ Pass if page loads | ❌ Fail if error

---

### WRK-14: Referrals page

1. Click "Referrals" in sidebar

2. **Verify**: Navigates to `/worker/referrals`

3. **Verify**: Referral code is displayed

4. **Verify**: Share buttons are visible

5. **Verify**: Referral history/stats are shown

6. **Result**: ✅ Pass if referrals display | ❌ Fail if blank

---

### WRK-15: Messages page

1. Click "Messages" in sidebar

2. **Verify**: Navigates to `/worker/messages`

3. **Verify**: Conversation list displays

4. **Verify**: Message input is visible when conversation selected

5. **Result**: ✅ Pass if messaging works | ❌ Fail if error

---

### WRK-16: Settings page

1. Click "Settings" in sidebar

2. **Verify**: Navigates to `/worker/settings`

3. **Verify**: Account settings options display

4. **Verify**: Notification preferences visible

5. **Verify**: Password change option available

6. **Result**: ✅ Pass if settings load | ❌ Fail if error

---

## Phase 4: Employer Features

### EMP-01: Employer dashboard loads

1. Login as employer: `aston@astonadvisory.com` / `Admin123#`

2. **Verify**: Redirected to `/employer`

3. **Verify**: Stats cards visible (Active Shifts, Total Workers, Pending Applications)

4. **Verify**: Recent shifts section visible

5. **Verify**: Quick actions visible (Post Shift, View Applications)

6. **Verify**: Sidebar shows all employer menu items

7. **Result**: ✅ Pass if dashboard renders | ❌ Fail if sections missing

---

### EMP-02: Post a new shift

1. Click "Post Shift" in sidebar or CTA button

2. **Verify**: Navigates to `/employer/post-shift`

3. **Verify**: Shift creation form displays

4. Enter title: `Test Warehouse Shift`

5. Enter description: `Picking and packing orders`

6. Enter date and time

7. Enter location using address autocomplete

8. **Verify**: Mapbox suggestions appear

9. Select a location

10. Enter hourly rate: `20`

11. Enter spots available: `5`

12. Select required skills

13. Click "Post Shift" button

14. **Verify**: Success toast appears

15. **Verify**: Redirected to shifts list or shift detail

16. **Result**: ✅ Pass if shift created | ❌ Fail if error

---

### EMP-03: Use AI shift template

1. On Post Shift page, look for "AI Templates" section

2. Click on a template (e.g., "Warehouse Helper")

3. **Verify**: Form fields auto-populate with template data

4. **Verify**: Title, description, skills are filled in

5. Modify as needed and post

6. **Result**: ✅ Pass if template applies | ❌ Fail if nothing happens

---

### EMP-04: View all shifts

1. Click "Shifts" in sidebar

2. **Verify**: Navigates to `/employer/shifts`

3. **Verify**: Shift list displays with all posted shifts

4. **Verify**: Status badges visible (Open, Filled, Completed)

5. **Verify**: Filter options available

6. **Result**: ✅ Pass if shifts display | ❌ Fail if blank

---

### EMP-05: View shift details

1. On Shifts page, click on a shift card

2. **Verify**: Navigates to `/employer/shifts/:id`

3. **Verify**: Shift details display

4. **Verify**: Applicants section visible

5. **Verify**: Attendance section visible (if applicable)

6. **Verify**: Edit and Cancel buttons visible

7. **Result**: ✅ Pass if details load | ❌ Fail if error

---

### EMP-06: Review applications

1. On shift detail page, find Applications section

2. **Verify**: List of applicants displays

3. **Verify**: Each applicant shows: Name, Rating, Skills match

4. Click on an applicant

5. **Verify**: Worker profile modal/sheet opens

6. **Verify**: Worker score card visible

7. **Result**: ✅ Pass if applications display | ❌ Fail if blank

---

### EMP-07: Approve an application

1. On shift detail page, find a pending applicant

2. Click "Approve" button next to applicant

3. **Verify**: Confirmation dialog appears

4. Confirm the approval

5. **Verify**: Status changes to "Approved"

6. **Verify**: Spots filled count increases

7. **Result**: ✅ Pass if approved | ❌ Fail if error

---

### EMP-08: Reject an application

1. On shift detail page, find a pending applicant

2. Click "Reject" button

3. **Verify**: Confirmation dialog appears

4. Confirm rejection

5. **Verify**: Applicant removed or status changes to "Rejected"

6. **Result**: ✅ Pass if rejected | ❌ Fail if error

---

### EMP-09: Cancel a shift

1. On shift detail page, click "Cancel Shift" button

2. **Verify**: Confirmation dialog appears with warning

3. Confirm cancellation

4. **Verify**: Shift status changes to "Cancelled"

5. **Verify**: Cannot edit or accept more applications

6. **Result**: ✅ Pass if cancelled | ❌ Fail if still active

---

### EMP-10: View workers

1. Click "Workers" in sidebar

2. **Verify**: Navigates to `/employer/workers`

3. **Verify**: List of workers who have worked for you displays

4. **Verify**: Rating and shift count visible per worker

5. **Result**: ✅ Pass if workers display | ❌ Fail if blank

---

### EMP-11: Rate a worker

1. On Workers page, find a worker from completed shift

2. Click "Rate" button

3. **Verify**: Rating modal opens

4. Select star rating (1-5)

5. Enter optional review text

6. Submit rating

7. **Verify**: Success toast appears

8. **Result**: ✅ Pass if rating saved | ❌ Fail if error

---

### EMP-12: Attendance tracking

1. Navigate to a shift that is in progress

2. **Verify**: Attendance section visible

3. **Verify**: Check-in/check-out status for each worker

4. If manual attendance needed, click "Record Attendance"

5. **Verify**: Modal opens for manual entry

6. **Result**: ✅ Pass if attendance visible | ❌ Fail if section missing

---

### EMP-13: Employer payments

1. Click "Payments" in sidebar

2. **Verify**: Navigates to `/employer/payments`

3. **Verify**: Payment history displays

4. **Verify**: Amounts and statuses visible

5. **Result**: ✅ Pass if payments load | ❌ Fail if error

---

### EMP-14: Employer analytics

1. Click "Analytics" in sidebar

2. **Verify**: Navigates to `/employer/analytics`

3. **Verify**: Charts display (spending, fill rate, etc.)

4. **Verify**: Key metrics visible

5. **Result**: ✅ Pass if analytics render | ❌ Fail if blank

---

### EMP-15: Employer messages

1. Click "Messages" in sidebar

2. **Verify**: Navigates to `/employer/messages`

3. **Verify**: Conversation list displays

4. Select a conversation

5. **Verify**: Message history visible

6. Type and send a message

7. **Verify**: Message appears in thread

8. **Result**: ✅ Pass if messaging works | ❌ Fail if error

---

### EMP-16: Employer settings

1. Click "Settings" in sidebar

2. **Verify**: Navigates to `/employer/settings`

3. **Verify**: Company settings visible

4. **Verify**: Notification preferences available

5. **Result**: ✅ Pass if settings load | ❌ Fail if error

---

## Phase 5: Admin Features

### ADM-01: Admin dashboard loads

1. Login as admin: `daniel.egwuonwu@torontomu.ca` / `Admin123#`

2. **Verify**: Redirected to `/admin`

3. **Verify**: Platform stats visible (Users, Shifts, Revenue)

4. **Verify**: Recent activity section visible

5. **Verify**: System alerts section visible

6. **Verify**: Sidebar shows admin menu items

7. **Result**: ✅ Pass if dashboard renders | ❌ Fail if sections missing

---

### ADM-02: User management

1. Click "Users" in sidebar

2. **Verify**: Navigates to `/admin/users`

3. **Verify**: User list displays with all users

4. **Verify**: Filter options (by role, status) available

5. Search for a user by email

6. **Verify**: Search results display

7. **Result**: ✅ Pass if users list works | ❌ Fail if error

---

### ADM-03: View user details

1. On Users page, click on a user row

2. **Verify**: User detail modal/sheet opens

3. **Verify**: User info displays (name, email, role, status)

4. **Verify**: Action buttons visible (Suspend, Delete, etc.)

5. **Result**: ✅ Pass if details show | ❌ Fail if error

---

### ADM-04: Suspend a user

1. On user details, click "Suspend" button

2. **Verify**: Confirmation dialog appears

3. Confirm suspension

4. **Verify**: User status changes to "Suspended"

5. **Verify**: Success toast appears

6. **Result**: ✅ Pass if suspended | ❌ Fail if still active

---

### ADM-05: Shift management

1. Click "Shifts" in sidebar

2. **Verify**: Navigates to `/admin/shifts`

3. **Verify**: All platform shifts display

4. **Verify**: Filter by status, date, employer available

5. **Verify**: Shift details accessible

6. **Result**: ✅ Pass if shifts display | ❌ Fail if blank

---

### ADM-06: Payments management

1. Click "Payments" in sidebar

2. **Verify**: Navigates to `/admin/payments`

3. **Verify**: Payment transactions display

4. **Verify**: Audit log accessible

5. **Verify**: Dispute section visible

6. **Result**: ✅ Pass if payments load | ❌ Fail if error

---

### ADM-07: Disputes management

1. Click "Disputes" in sidebar

2. **Verify**: Navigates to `/admin/disputes`

3. **Verify**: Dispute list displays

4. **Verify**: Status filter available (Open, Resolved, Escalated)

5. Click on a dispute

6. **Verify**: Dispute details display

7. **Result**: ✅ Pass if disputes work | ❌ Fail if error

---

### ADM-08: Resolve a dispute

1. Open an open dispute

2. Review dispute details and evidence

3. Click "Resolve" button

4. Enter resolution notes

5. Submit resolution

6. **Verify**: Dispute status changes to "Resolved"

7. **Verify**: Resolution timestamp recorded

8. **Result**: ✅ Pass if resolved | ❌ Fail if error

---

### ADM-09: Verifications management

1. Click "Verifications" in sidebar

2. **Verify**: Navigates to `/admin/verifications`

3. **Verify**: Pending verifications list displays

4. **Verify**: Filter by status available

5. Click on a verification

6. **Verify**: Documents/details display

7. **Result**: ✅ Pass if verifications load | ❌ Fail if error

---

### ADM-10: Approve worker verification

1. Open a pending verification

2. Review ID document and selfie

3. Click "Approve" button

4. **Verify**: Verification status changes to "Verified"

5. **Verify**: Worker profile updated

6. **Result**: ✅ Pass if approved | ❌ Fail if error

---

### ADM-11: Reject worker verification

1. Open a pending verification

2. Click "Reject" button

3. Enter rejection reason

4. Confirm rejection

5. **Verify**: Status changes to "Rejected"

6. **Verify**: Reason is recorded

7. **Result**: ✅ Pass if rejected | ❌ Fail if error

---

### ADM-12: Referrals management

1. Click "Referrals" in sidebar

2. **Verify**: Navigates to `/admin/referrals`

3. **Verify**: Referral statistics display

4. **Verify**: Referral list visible

5. **Result**: ✅ Pass if referrals load | ❌ Fail if error

---

### ADM-13: Locations management

1. Click "Locations" in sidebar

2. **Verify**: Navigates to `/admin/locations`

3. **Verify**: Location data displays

4. **Result**: ✅ Pass if locations load | ❌ Fail if error

---

### ADM-14: Notifications management

1. Click "Notifications" in sidebar

2. **Verify**: Navigates to `/admin/notifications`

3. **Verify**: Notification center displays

4. **Verify**: Can send broadcast notifications

5. **Result**: ✅ Pass if notifications work | ❌ Fail if error

---

### ADM-15: Admin analytics

1. Click "Analytics" in sidebar

2. **Verify**: Navigates to `/admin/analytics`

3. **Verify**: Platform-wide charts display

4. **Verify**: Key metrics visible (users, revenue, shifts)

5. **Result**: ✅ Pass if analytics render | ❌ Fail if blank

---

### ADM-16: Admin settings

1. Click "Settings" in sidebar

2. **Verify**: Navigates to `/admin/settings`

3. **Verify**: Platform settings display

4. **Result**: ✅ Pass if settings load | ❌ Fail if error

---

## Phase 6: Super Admin Features

### SADM-01: Admin management access

1. Login as super admin: `dan.egwuonwu@gmail.com` / `Admin123#`

2. **Verify**: Redirected to `/admin`

3. **Verify**: "Admin Management" appears in sidebar

4. Click "Admin Management"

5. **Verify**: Navigates to `/admin/admins`

6. **Verify**: List of admin users displays

7. **Result**: ✅ Pass if admin management accessible | ❌ Fail if not visible

---

### SADM-02: Create new admin

1. On Admin Management page, click "Add Admin" button

2. **Verify**: Admin creation form opens

3. Enter admin email and details

4. Select role (Admin or Super Admin)

5. Submit form

6. **Verify**: Success message appears

7. **Verify**: New admin appears in list

8. **Result**: ✅ Pass if admin created | ❌ Fail if error

---

### SADM-03: Remove admin privileges

1. On Admin Management page, find an admin user

2. Click "Remove Admin" or similar action

3. **Verify**: Confirmation dialog appears

4. Confirm removal

5. **Verify**: Admin role removed from user

6. **Result**: ✅ Pass if role removed | ❌ Fail if still admin

---

### SADM-04: Regular admin cannot access admin management

1. Login as regular admin: `daniel.egwuonwu@torontomu.ca` / `Admin123#`

2. Look for "Admin Management" in sidebar

3. **Verify**: "Admin Management" is NOT visible

4. Try to navigate directly to `/admin/admins`

5. **Verify**: Access denied or redirected

6. **Result**: ✅ Pass if access restricted | ❌ Fail if accessible

---

## Phase 7: Payments & Stripe

### PAY-01: Stripe Connect onboarding (Worker)

1. Login as worker

2. Navigate to `/worker/payments`

3. **Verify**: Stripe Connect status section visible

4. If not connected, click "Connect with Stripe" button

5. **Verify**: Redirected to Stripe onboarding flow

6. **Result**: ✅ Pass if onboarding initiates | ❌ Fail if error

---

### PAY-02: View payment history (Worker)

1. Login as worker with completed shifts

2. Navigate to `/worker/payments`

3. **Verify**: Payment history list displays

4. **Verify**: Each payment shows: Amount, Date, Status, Shift reference

5. **Result**: ✅ Pass if history displays | ❌ Fail if blank

---

### PAY-03: Shift payment creation (Employer)

1. Login as employer

2. Post a new shift with workers assigned

3. When shift completes, navigate to Payments

4. **Verify**: Payment record created for completed shift

5. **Verify**: Status shows processing or completed

6. **Result**: ✅ Pass if payment created | ❌ Fail if missing

---

### PAY-04: File a payment dispute

1. Login as worker or employer

2. Navigate to Payments

3. Find a payment and click "Dispute" button

4. **Verify**: Dispute form opens

5. Select dispute type and enter reason

6. Submit dispute

7. **Verify**: Success message appears

8. **Verify**: Dispute appears in admin panel

9. **Result**: ✅ Pass if dispute filed | ❌ Fail if error

---

### PAY-05: Payment audit log (Admin)

1. Login as admin

2. Navigate to `/admin/payments`

3. Find "Audit Log" section or tab

4. **Verify**: Payment audit entries display

5. **Verify**: Each entry shows: Action, Actor, Timestamp

6. **Result**: ✅ Pass if audit log works | ❌ Fail if error

---

## Phase 8: Real-time & Notifications

### RT-01: Real-time message delivery

1. Login as worker in one browser/tab

2. Login as employer in another browser/tab

3. From employer, send a message to the worker

4. **Verify**: Message appears in worker's chat without refresh

5. Reply from worker

6. **Verify**: Reply appears in employer's chat instantly

7. **Result**: ✅ Pass if real-time works | ❌ Fail if requires refresh

---

### RT-02: Application notification

1. Login as employer

2. In another session, login as worker

3. Worker applies to employer's shift

4. **Verify**: Employer receives notification (bell icon badge)

5. Click notification dropdown

6. **Verify**: Application notification visible

7. **Result**: ✅ Pass if notification received | ❌ Fail if not received

---

### RT-03: Approval notification

1. Login as worker

2. In another session, login as employer

3. Employer approves worker's application

4. **Verify**: Worker receives notification

5. **Verify**: Notification shows shift details

6. **Result**: ✅ Pass if notification received | ❌ Fail if missing

---

### RT-04: Browser push notifications

1. Login as any user

2. Navigate to Settings

3. Find "Notification Preferences"

4. Enable browser notifications

5. **Verify**: Browser permission prompt appears

6. Allow notifications

7. **Verify**: Settings show notifications enabled

8. **Result**: ✅ Pass if push enabled | ❌ Fail if error

---

### RT-05: Notification dropdown

1. Login as any user with notifications

2. Click on bell icon in navigation

3. **Verify**: Dropdown shows recent notifications

4. **Verify**: Unread count badge visible

5. Click on a notification

6. **Verify**: Navigates to relevant page

7. **Verify**: Notification marked as read

8. **Result**: ✅ Pass if dropdown works | ❌ Fail if error

---

## Phase 9: Maps & Location

### MAP-01: Address autocomplete

1. Navigate to Post Shift page (employer)

2. Click on location input field

3. Type: `123 Main Street`

4. **Verify**: Mapbox autocomplete suggestions appear

5. **Verify**: Suggestions include address, city, postal code

6. Select a suggestion

7. **Verify**: Full address populates in field

8. **Result**: ✅ Pass if autocomplete works | ❌ Fail if no suggestions

---

### MAP-02: Shift map view

1. Login as worker

2. Navigate to Find Shifts

3. Click "Map" toggle button

4. **Verify**: Map displays with zoom and pan controls

5. **Verify**: Shift markers appear on map

6. **Verify**: Markers are positioned at correct locations

7. **Result**: ✅ Pass if map renders | ❌ Fail if blank or error

---

### MAP-03: Map marker interaction

1. On shift map view

2. Click on a shift marker

3. **Verify**: Popup/tooltip appears with shift preview

4. **Verify**: Shows title, rate, company name

5. Click popup to view full details

6. **Verify**: Shift details sheet opens

7. **Result**: ✅ Pass if interaction works | ❌ Fail if nothing happens

---

### MAP-04: Location-based filtering

1. On Find Shifts page

2. Enter a location in the filter

3. Set radius to 10 miles

4. **Verify**: Only shifts within 10 miles display

5. Change radius to 50 miles

6. **Verify**: More shifts appear (if available)

7. **Result**: ✅ Pass if distance filter works | ❌ Fail if no effect

---

### MAP-05: Shift detail map

1. Open any shift details (worker or employer)

2. **Verify**: Small map shows shift location

3. **Verify**: Marker is placed correctly

4. **Verify**: Map is interactive (zoom, pan)

5. **Result**: ✅ Pass if map displays | ❌ Fail if missing

---

## Phase 10: Security & RBAC

### SEC-01: Worker cannot access employer routes

1. Login as worker: `promiseegwuonwu1@gmail.com` / `Admin123#`

2. Try to navigate directly to `/employer`

3. **Verify**: Access denied or redirected to `/worker`

4. Try `/employer/post-shift`

5. **Verify**: Access denied

6. **Result**: ✅ Pass if blocked | ❌ Fail if employer page loads

---

### SEC-02: Employer cannot access worker routes

1. Login as employer: `aston@astonadvisory.com` / `Admin123#`

2. Try to navigate directly to `/worker`

3. **Verify**: Access denied or redirected to `/employer`

4. Try `/worker/shifts`

5. **Verify**: Access denied

6. **Result**: ✅ Pass if blocked | ❌ Fail if worker page loads

---

### SEC-03: Non-admin cannot access admin routes

1. Login as worker or employer

2. Try to navigate to `/admin`

3. **Verify**: Access denied or redirected

4. Try `/admin/users`

5. **Verify**: Access denied

6. **Result**: ✅ Pass if blocked | ❌ Fail if admin page loads

---

### SEC-04: Unauthenticated users redirected

1. Log out completely

2. Try to navigate to `/worker`

3. **Verify**: Redirected to `/auth`

4. Try `/employer`

5. **Verify**: Redirected to `/auth`

6. Try `/admin`

7. **Verify**: Redirected to `/admin/login`

8. **Result**: ✅ Pass if all redirects work | ❌ Fail if protected routes accessible

---

### SEC-05: Session persistence

1. Login as any user

2. Close browser tab (not full browser)

3. Open new tab and navigate to app

4. **Verify**: Still logged in

5. Navigate to dashboard

6. **Verify**: Dashboard loads without re-login

7. **Result**: ✅ Pass if session persists | ❌ Fail if logged out

---

### SEC-06: Password change

1. Login as any user

2. Navigate to Settings

3. Find "Change Password" option

4. Enter current password

5. Enter new password (twice)

6. Submit change

7. **Verify**: Success message appears

8. Log out and log back in with new password

9. **Verify**: Login successful with new password

10. **Result**: ✅ Pass if password changed | ❌ Fail if error

---

### SEC-07: Data isolation - workers only see their data

1. Login as worker A

2. Navigate to My Applications

3. Note the applications shown

4. Log out and login as worker B

5. Navigate to My Applications

6. **Verify**: Different applications shown (worker B's)

7. **Verify**: Cannot see worker A's applications

8. **Result**: ✅ Pass if data isolated | ❌ Fail if other user's data visible

---

### SEC-08: Data isolation - employers only see their shifts

1. Login as employer A

2. Navigate to Shifts

3. Note the shifts shown

4. Log out and login as employer B

5. Navigate to Shifts

6. **Verify**: Different shifts shown (employer B's)

7. **Verify**: Cannot see employer A's private shift data

8. **Result**: ✅ Pass if data isolated | ❌ Fail if other employer's data visible

---

## Test Execution Summary

| Phase | Test Count | Category |
|-------|------------|----------|
| Phase 1 | 7 | Public Pages |
| Phase 2 | 14 | Authentication |
| Phase 3 | 16 | Worker Features |
| Phase 4 | 16 | Employer Features |
| Phase 5 | 16 | Admin Features |
| Phase 6 | 4 | Super Admin Features |
| Phase 7 | 5 | Payments & Stripe |
| Phase 8 | 5 | Real-time & Notifications |
| Phase 9 | 5 | Maps & Location |
| Phase 10 | 8 | Security & RBAC |
| **Total** | **96** | **All Categories** |

---

**Document Version:** 4.0.0  
**Last Updated:** January 2026  
**Format:** Step-by-step execution guide with verify/result markers
