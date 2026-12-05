# KakvoYam

A React Native mobile application where clients record their meals in a three-day food diary and nutritionists can review client information, diary entries, and attached meal photos.

Final project for [SoftUni React Native](https://softuni.bg/).

**APK Download:** _Add the public APK download link here after the Android build is generated._

**Repository:** https://github.com/hristopiperkov/KakvoYam

## Test Accounts

Admin:
john@abv.bg
password: asdasd

Client:
tosho@abv.bg
password: 123456

## Documentation

### Architecture

Built with React Native, Expo, Expo Router, and Supabase.

- `src/app/` — file-based routes and navigation layouts.
- `src/screens/` — authentication, client, and administrator screens.
- `src/components/` — shared UI components, including the scrollable screen container.
- `src/contexts/auth-context/` — authentication provider and shared session state.
- `src/api/` — Supabase authentication, profile, diary, and storage requests.
- `src/constants/` — theme values and meal-related constants.

Supabase provides authentication, PostgreSQL data storage, and Storage for meal photos. The application reads its Supabase URL and publishable key from environment variables.

### Installation

Requires Node.js and npm. The Expo application is inside the `kakvo-yam/` directory of this repository.

```bash
git clone https://github.com/hristopiperkov/KakvoYam.git
cd KakvoYam/kakvo-yam
npm ci
```

Create a local `.env` file from the example:

```bash
cp .env.example .env
```

On Windows PowerShell, use:

```powershell
Copy-Item .env.example .env
```

Add the project's Supabase values to `.env`:

```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

The `.env` file is ignored by Git. Never commit private keys, passwords, or other secrets. The publishable key is intended for client applications, but database access must still be protected by correctly configured Supabase Row Level Security policies.

Start the development server:

```bash
npx expo start
```

Clear the Metro cache when troubleshooting bundling issues:

```bash
npx expo start -c
```

Run the project lint check:

```bash
npm run lint
```

### Backend Setup

The application expects a Supabase project with authentication enabled and the following data resources:

- `profiles` — user profile information and the `client` / `admin` role.
- `diary_sessions` — a client's diary sessions.
- `diary_days` — the individual days belonging to a diary session.
- `food_entries` — meal records belonging to a diary day.
- `meal-photos` Storage bucket — uploaded meal images.

The database relationships, profile creation logic, diary-day creation logic, and Row Level Security policies must be configured in Supabase. The client-side route guards control the visible application navigation; they do not replace backend authorization policies.

## Functional Guide

### 1. Project Overview

**Application Name:** KakvoYam  
**Application Category / Topic:** Health, nutrition, and food diary.

**Main Purpose:** KakvoYam helps clients record their meals, snacks, drinks, quantities, preparation details, and meal photos over a three-day diary period. Nutritionists can access client records and review the submitted food diary information, including attached photos.

### 2. User Access & Permissions

**Guest (Not Authenticated):**

Guests can access the Login and Register screens. The application does not expose the client or administrator areas before authentication.

**Authenticated Client:**

Clients have three main tabs:

- **Home** — an introduction to the three-day diary process and a shortcut to the diary.
- **Diary** — view existing diary sessions, create a new three-day diary, and open individual diary days.
- **Profile** — account screen with the logout action. Profile editing is not currently implemented in this screen.

Clients can create food entries and edit or delete their own draft diary entries. They can attach a photo using the camera or photo library. Entries are read-only when the associated diary session is not in `draft` status.

**Authenticated Administrator:**

Administrators have three main tabs:

- **Dashboard** — administrator landing screen; currently a structural placeholder.
- **Clients** — retrieve and browse registered client accounts.
- **Profile** — account screen with the logout action.

From the Clients section, an administrator can open a client's details and then open a diary session to inspect its days, meal details, and available photos. The diary review screen is read-only; administrator comments and review submission are not currently exposed in the UI.

### 3. Authentication & Session Handling

**Authentication Flow:**

1. On startup, `AuthProvider` restores the current Supabase session and subscribes to authentication state changes.
2. While authentication and the user's profile are loading, the application displays a loading state.
3. Guests are redirected to Login. Authenticated users are routed according to their profile role: `client` or `admin`.
4. Login and registration use Supabase Authentication. A profile record is associated with the authenticated user through the project's backend profile setup.
5. Logout calls Supabase sign-out and returns the user to the authentication flow.

**Session Persistence:**

The Supabase client is configured with `persistSession` and `autoRefreshToken`. The project installs Expo SQLite's local-storage implementation before creating the Supabase client, allowing the authentication session to persist between app launches.

### 4. Navigation Structure

**Root Navigation Logic:**

Expo Router provides file-based navigation. The root Stack contains the index route and the authentication, client, and administrator route groups. The root route checks authentication state and redirects to the appropriate section.

**Main Navigation:**

Authenticated users are separated into role-specific bottom tab navigators:

- Client Tabs: Home, Diary, Profile.
- Administrator Tabs: Dashboard, Clients, Profile.

**Nested Navigation:**

Stack navigators are nested inside the client Diary section and administrator Clients section. These stacks provide the list-to-details flows while preserving the parent tab navigation.

**Main Routes:**

| Route | Screen | Access |
| --- | --- | --- |
| `/` | Role-based redirect | Public entry point |
| `/auth/login` | Login | Guest only |
| `/auth/register` | Register | Guest only |
| `/client` | Client Home | Client |
| `/client/diary` | Diary sessions | Client |
| `/client/diary/[dayId]` | Diary day details and food entries | Client; dynamic route |
| `/client/profile` | Client account and logout | Client |
| `/admin` | Administrator dashboard placeholder | Admin |
| `/admin/clients` | Client list | Admin |
| `/admin/clients/[clientId]` | Client details and diary sessions | Admin; dynamic route |
| `/admin/clients/[clientId]/diaries/[sessionId]` | Client diary review | Admin; dynamic route |
| `/admin/profile` | Administrator account and logout | Admin |

### 5. List → Details Flow

**Client Diary Flow:**

The Diary screen fetches the authenticated client's diary sessions and their associated days. Selecting a day opens the diary details screen. The selected `dayId` is passed as a route parameter and used to retrieve the day, its diary session, and its food entries.

**Administrator Client Flow:**

The Clients screen fetches client profiles. Selecting a client opens the details screen with the selected `clientId`. The details screen loads the client's profile and diary sessions. Selecting a diary session opens the review screen with both `clientId` and `sessionId` route parameters.

### 6. Data Source & Backend

**Backend Type:** Real backend — Supabase.

Supabase Authentication manages user registration, login, logout, and persisted sessions. Supabase PostgreSQL stores profiles, diary sessions, diary days, and food entries. Supabase Storage stores meal photographs in the `meal-photos` bucket.

### 7. Data Operations (CRUD)

**Read (GET):**

- The client Diary screen loads diary sessions and their days.
- The diary day screen loads a selected day, its parent session, and its food entries.
- The administrator Clients screen loads client profiles.
- Client Details loads one profile and the client's diary sessions.
- Diary Review loads the selected session, its days, food entries, and signed photo URLs.

**Create (POST):**

- A client chooses a start date and creates a new three-day diary session.
- A client adds food entries to a diary day with meal type, food name, quantity, unit, optional time, preparation, notes, homemade status, and an optional photo.
- A selected meal photo is uploaded to Supabase Storage and its storage path is saved with the food entry.

**Update (PATCH):**

- A client can edit an existing food entry while its diary session is in `draft` status.
- The form is prefilled with the selected entry's current values. After a successful update, the entry is updated in the screen state.

**Delete (DELETE):**

- A client can delete a food entry while its diary session is in `draft` status.
- If the entry has an associated photo, the application also attempts to remove that photo from Supabase Storage.

**Refresh and UI States:**

The client Diary and administrator Clients lists support pull-to-refresh. Data-loading screens display activity indicators, and data errors are shown in the UI with retry actions where implemented. Empty lists and days without entries have dedicated empty states.

### 8. Forms & Validation

**Forms Used:**

- Registration.
- Login.
- Create a three-day diary (start-date selection).
- Create and edit food entries.

**Validation Rules:**

| Field | Rules |
| --- | --- |
| Full name | Required; at least 2 characters after trimming |
| Email | Required; must match the email format check |
| Registration password | Required; minimum 6 characters |
| Confirm password | Required; must match the password |
| Food name | Required; maximum 120 characters |
| Quantity | Required; must be a finite number greater than zero |
| Meal time | Optional; when provided, must use `HH:MM` 24-hour format |

At least three fields have dedicated validation, including complex rules such as password length and matching confirmation. Validation messages are displayed beside the relevant fields or in the form error area.

### 9. React Native UI & Input Controls

The application uses controlled React Native inputs and component state for forms. Login and registration screens use `KeyboardAvoidingView`, `ScrollView`, and safe-area handling to keep fields accessible while the keyboard is visible. The shared `Screen` component provides safe-area layout, keyboard avoidance, and optional pull-to-refresh support.

Additional input controls include:

- Native `DateTimePicker` for selecting the start date of a diary.
- Custom selection modals for meal type and quantity unit.
- A toggle control for marking a food entry as homemade.

The root layout configures the light-content status bar to match the dark application theme.

### 10. Native Device Features

**Used Native Feature(s):** Camera and Image Picker.

**Usage Description:**

The food-entry form allows clients to take a meal photo with the device camera or choose an existing image from the photo library. The application requests the relevant device permission, checks that image data is available, limits the selected image to 5 MB, uploads it to Supabase Storage, and displays a signed image URL in the diary and administrator review screens.

### 11. Typical User Flow

1. A client registers or logs in.
2. The client opens Diary and creates a three-day diary by selecting its starting date.
3. The client opens each diary day and adds meals, quantities, times, notes, and optional photographs.
4. The client can edit or delete food entries while the diary session remains in draft status.
5. An administrator logs in, opens Clients, selects a client, and opens one of the client's diary sessions to review the recorded information and meal photos.
6. Either user can log out from the Profile tab.

### 12. Error & Edge Case Handling

- **Authentication errors:** Login and registration display validation and backend error messages. Route layouts wait for authentication/profile loading before redirecting.
- **Network or data errors:** Screens display error messages instead of silently treating failed requests as successful. Retry controls are available on relevant loading/error screens.
- **Empty data:** The client diary, client list, and diary day screens display empty-state messages when there are no records.
- **Missing route parameters:** Detail screens validate required IDs before requesting records and show an error state when an identifier is missing or invalid.
- **Unavailable photos:** If a photo cannot be uploaded or its signed URL cannot be retrieved, the form or review screen displays an appropriate message.
- **Read-only diaries:** Food-entry editing and deletion are limited to diary sessions with `draft` status.

## Author

**Hristo Piperkov**  
GitHub: https://github.com/hristopiperkov