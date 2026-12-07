# KakvoYam

A React Native mobile application where clients record meals in a three-day food diary and nutritionists can review client information, diary entries, and meal photos.

Final project for [SoftUni React Native](https://softuni.bg/).

## 📥 Download

**KakvoYam v1.0.0 – Android APK**

[GitHub Release](https://github.com/hristopiperkov/KakvoYam/releases/tag/v1.0.0) · [MediaFire](https://www.mediafire.com/file/7om4isszi9dudjv/KakvoYamv2.apk/file) · [Google Drive](https://drive.google.com/file/d/1iw1tAjawdMMMAc5iYD-C4RCLtqQIZNxW/view?usp=sharing) · [Expo Build](https://expo.dev/accounts/hristopiperkov/projects/kakvo-yam/builds/aabd2d74-869e-4dec-ac36-254d24daff1e)

## 💻 Repository

[GitHub – KakvoYam](https://github.com/hristopiperkov/KakvoYam)

## 🧪 Test Accounts

| Role | Email | Password |
| --- | --- | --- |
| Nutrisionist | john@abv.bg | asdasd |
| Client | tosho@abv.bg | 123456 |

## 📚 Documentation

### 🏗️ Architecture

Built with React Native, Expo, Expo Router, and Supabase.

- `src/app/` — File-based routes and navigation.
- `src/screens/` — Authentication, client, and administrator screens.
- `src/components/` — Reusable UI components.
- `src/contexts/auth-context/` — Authentication context and session management.
- `src/api/` — Supabase requests.
- `src/constants/` — Theme and application constants.

Supabase provides authentication, PostgreSQL database storage, and Storage for meal photos.

### ⚙️ Installation

Requires Node.js and npm.

```bash
git clone https://github.com/hristopiperkov/KakvoYam.git
cd KakvoYam/kakvo-yam
npm ci
```

Create a local `.env` file using `.env.example`:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Configure Supabase:

```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Start development:

```bash
npx expo start
```

Run lint:

```bash
npm run lint
```

Clear the Metro cache when troubleshooting:

```bash
npx expo start -c
```

Keep `.env` private. Database access must be protected by Supabase Row Level Security (RLS).

### 🗄️ Backend

**Backend:** Supabase (Authentication, PostgreSQL, and Storage).

| Resource | Purpose |
| --- | --- |
| `profiles` | User profiles and roles |
| `diary_sessions` | Three-day diary sessions |
| `diary_days` | Individual diary days |
| `food_entries` | Meal records |
| `meal-photos` | Meal image storage |

Database relationships, profile and diary-day creation logic, and RLS policies must be configured in Supabase.

## 📖 Functional Guide

### 1. Project Overview

**Application:** KakvoYam  
**Category:** Health, nutrition, and food diary.

KakvoYam allows clients to record meals, quantities, preparation details, and photos over three days. Nutritionists can access client records and review submitted food diaries.

### 2. User Access & Permissions

**Guest:** Access to Login and Register screens. Client and administrator areas require authentication.

**Client:** Home, Diary, and Profile tabs. Clients can create diary sessions, manage food entries, and attach meal photos. Editing and deletion are available while a diary session is in `draft` status.

**Administrator:** Dashboard, Clients, and Profile tabs. Administrators can browse clients and review their diary sessions, days, meals, and photos. Diary review is read-only.

### 3. Authentication & Session Handling

- Supabase Auth handles registration, login, and logout.
- `AuthProvider` restores the session and listens for authentication changes.
- Guests are redirected to Login; authenticated users are routed according to their `client` or `admin` role.
- Supabase sessions persist between app launches using Expo SQLite local storage, `persistSession`, and `autoRefreshToken`.

### 4. Navigation Structure

Expo Router provides a root Stack with authentication, client, and administrator route groups.

Role-based bottom tabs:

- **Client:** Home, Diary, Profile.
- **Admin:** Dashboard, Clients, Profile.

Nested Stacks support diary details and administrator client/diary review flows.

**Parameterized Routes:**

- `/client/diary/[dayId]`
- `/admin/clients/[clientId]`
- `/admin/clients/[clientId]/diaries/[sessionId]`

### 5. List → Details Flow

- **Client:** Diary sessions → Diary day → Food entries. The selected `dayId` is passed through route parameters.
- **Admin:** Client list → Client details → Diary review. The `clientId` and `sessionId` are passed through route parameters.

### 6. Data Source & Backend

**Backend:** Real backend using Supabase.

- **Supabase Auth** — Authentication and session management.
- **PostgreSQL** — User profiles, diary sessions, diary days, and food entries.
- **Supabase Storage** — Meal photographs.

### 7. Data Operations (CRUD)

- **Read (GET):** Retrieve diary sessions, days, food entries, client profiles, and diary reviews.
- **Create (POST):** Create three-day diary sessions and food entries with optional photos.
- **Update (PATCH):** Edit food entries belonging to draft sessions.
- **Delete (DELETE):** Delete draft food entries and attempt to remove associated images.

Diary and client lists support pull-to-refresh. Loading, error, retry, and empty states are implemented where applicable.

### 8. Forms & Validation

**Forms:** Registration, login, diary creation, and food-entry creation/editing.

| Field | Validation |
| --- | --- |
| Full name | Required, minimum 2 characters |
| Email | Required, valid email format |
| Password | Required, minimum 6 characters |
| Confirm password | Must match password |
| Food name | Required, maximum 120 characters |
| Quantity | Required, positive finite number |
| Meal time | Optional, `HH:MM` format |

### 9. React Native UI & Input Controls

- Controlled inputs and component state.
- `KeyboardAvoidingView` and `ScrollView`.
- Safe-area and status-bar configuration.
- Native `DateTimePicker`.
- Custom meal-type and quantity-unit selection modals.
- Homemade toggle control.

### 10. Native Device Features

**Camera / Image Picker**

Clients can take meal photos using the camera or select images from the photo library.

The application handles permissions, limits images to 5 MB, uploads photos to Supabase Storage, and displays signed image URLs.

### 11. Typical User Flow

1. Client registers or logs in.
2. Creates a three-day diary.
3. Adds meals, quantities, notes, and optional photos.
4. Edits or deletes entries while the diary is in draft status.
5. Administrator selects a client and reviews their diary.
6. Users can log out from Profile.

### 12. Error & Edge Case Handling

- **Authentication:** Displays login and registration errors and protects authenticated routes.
- **Network:** Loading and error states with retry actions where implemented.
- **Empty data:** Dedicated empty states for diaries, clients, and food entries.
- **Invalid routes:** Validates required IDs and handles missing records.
- **Photos:** Handles upload and image retrieval failures.
- **Read-only sessions:** Editing and deleting food entries are limited to draft sessions.

## 👨‍💻 Author

**Hristo Piperkov**

[GitHub Profile](https://github.com/hristopiperkov)