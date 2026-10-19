<div align="center">

```
  ██████╗ ██╗      █████╗ ██╗   ██╗███╗   ███╗ █████╗ ████████╗███████╗
  ██╔══██╗██║     ██╔══██╗╚██╗ ██╔╝████╗ ████║██╔══██╗╚══██╔══╝██╔════╝
  ██████╔╝██║     ███████║ ╚████╔╝ ██╔████╔██║███████║   ██║   █████╗  
  ██╔═══╝ ██║     ██╔══██║  ╚██╔╝  ██║╚██╔╝██║██╔══██║   ██║   ██╔══╝  
  ██║     ███████╗██║  ██║   ██║   ██║ ╚═╝ ██║██║  ██║   ██║   ███████╗
  ╚═╝     ╚══════╝╚═╝  ╚═╝   ╚═╝   ╚═╝     ╚═╝╚═╝  ╚═╝   ╚═╝   ╚══════╝
```

### **Find your squad. Play your sport. Anywhere, anytime.**

A production-ready mobile platform connecting amateur sports athletes to host, discover, and join pickup games in their local city.

---

[![Expo](https://img.shields.io/badge/Expo-SDK_57-1B1F23?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev)
[![React Native](https://img.shields.io/badge/React_Native-0.86-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactnative.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Supabase](https://img.shields.io/badge/Supabase-Database%20%26%20Realtime-1C1C1C?style=for-the-badge&logo=supabase&logoColor=3ECF8E)](https://supabase.com)
[![Clerk](https://img.shields.io/badge/Clerk-Auth%20Session-6C47FF?style=for-the-badge&logo=clerk&logoColor=white)](https://clerk.com)
[![Google Maps](https://img.shields.io/badge/Google_Maps-Places%20API-4285F4?style=for-the-badge&logo=googlemaps&logoColor=white)](https://developers.google.com/maps)
[![License: MIT](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge)](https://opensource.org/licenses/MIT)

[Features](#-feature-highlights) • [System Architecture](#-system-architecture) • [Quick Start](#-quick-start) • [Environment](#-environment-variables) • [Database](#-database--migrations) • [EAS Cloud Build](#-eas-cloud-build)

</div>

---

## ⚡ 60-Second Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/yuvi-unthinkable/PlayMate.git && cd PlayMate

# 2. Install dependencies
npm install

# 3. Configure your local environment
cp .env.example .env.local

# 4. Fire up the development bundler
npx expo start
```

---

## 📖 The Problem & The Solution

Finding reliable teammates or pickup games in urban areas is often broken:
- **Flaky Rosters:** Group chats on WhatsApp/Telegram collapse due to unconfirmed headcounts.
- **Skill Discrepancies:** Advanced players end up in beginner lobbies (or vice-versa), ruining game flow.
- **Venue Chaos:** Pinning exact turf locations, gate numbers, and kick-off timings is cumbersome.

**PlayMate** solves this with dedicated **game rooms**, **GPS-based discovery**, **skill-level filtering**, and **real-time in-app match chats**.

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    subgraph Client["📱 PlayMate Mobile App (React Native / Expo SDK 57)"]
        direction TB
        AuthScreen["Auth & Login\n(Clerk OAuth / Phone)"]
        Onboarding["Profile Onboarding\n(City, Sports, Skill Level)"]
        Dashboard["Home Dashboard\n(Nearby Games Feed)"]
        Discover["Game Explorer\n(Sport Filters & Radius Search)"]
        HostRoom["Host a Match\n(Google Places Autocomplete)"]
        MatchRoom["Room Details\n(Host Roster Management)"]
        LiveChat["In-Room Group Chat\n(Realtime Messaging)"]
    end

    subgraph External["☁️ Cloud Services & APIs"]
        Clerk["🔐 Clerk Auth\n(Session & Identity)"]
        GPlaces["🗺️ Google Maps Platform\n(Places API & Geocoding)"]
        SupaDB[("⚡ Supabase PostgreSQL\n(PostGIS + RLS Policies)")]
        SupaRT["📡 Supabase Realtime\n(WebSocket Channel Broadcasts)"]
    end

    AuthScreen <-->|Token & JWT Verification| Clerk
    HostRoom <-->|Venue Search & Geocoding| GPlaces
    Dashboard <-->|Query Nearby Matches| SupaDB
    Discover <-->|Filter by Radius & Sport| SupaDB
    MatchRoom <-->|Join Requests & Approvals| SupaDB
    LiveChat <-->|Live Message Streaming| SupaRT
    Onboarding -->|Persist Player Profile| SupaDB
```

---

## ✨ Feature Highlights

| Feature | Screen / Route | Description | Tech Used |
| :--- | :--- | :--- | :--- |
| **Authentication** | `src/app/(auth)/` | Passwordless phone & OAuth sign-in with instant auto-session restoration. | `@clerk/expo`, `expo-secure-store` |
| **Interactive Onboarding** | `src/app/onboarding/` | Multi-step city picker with waitlist option, 18+ age verification, and sports profiling. | Supabase, React Native Forms |
| **Home Radar** | `src/app/(tabs)/index.tsx` | Real-time feed of games within a 15 km radius with spot indicators and quick-actions. | `expo-location`, Supabase RLS |
| **Game Explorer** | `src/app/(tabs)/find.tsx` | Search by venue or title; filter by sport, required skill level, and radius. | Haversine GeoDistance, Supabase |
| **Match Creation** | `src/app/rooms/create.tsx` | Host sports games with live Google Places search, date pickers, and skill tags. | Google Places API, DateTimePicker |
| **Roster Control** | `src/app/rooms/[id].tsx` | Host moderation dashboard: review applicant profiles and approve or reject players. | Supabase Postgres Transactions |
| **Realtime Chat** | `src/app/rooms/chat.tsx` | Dedicated match chat for approved teammates with instant WebSocket sync. | Supabase Realtime Channels |
| **User Profile** | `src/app/(tabs)/profile.tsx` | Manage player sports, skill badges, preferences, and toggle city locations. | Custom Reanimated Components |

---

## 🗂️ Project Directory Tour

```
PlayMate/
├── .env.example                     # 🔑 Formatted environment template
├── app.json                         # ⚙️ Expo app config, plugins, and scheme
├── eas.json                         # 🚀 Cloud build & deployment profiles
├── supabase/
│   └── migrations/                  # 💾 PostgreSQL schemas & RLS policies
│       ├── 20261014_phase1_init.sql # Baseline tables & seed data
│       └── 20261016_full_schema.sql # Complete schema with rooms & chat
└── src/
    ├── app/                         # 📱 Expo Router 57 screens (file-based)
    │   ├── _layout.tsx              # Root app wrapper (Clerk, Location, Onboarding)
    │   ├── (auth)/                  # Authentication flows (welcome, login)
    │   ├── (tabs)/                  # Bottom navigation tab screens
    │   │   ├── index.tsx            # Home dashboard & upcoming matches
    │   │   ├── find.tsx             # Game search & filtering
    │   │   ├── chats.tsx            # Active match conversations
    │   │   └── profile.tsx          # User profile & sport badges
    │   ├── onboarding/              # First-run player setup (city, skill tiers)
    │   └── rooms/                   # Match room views
    │       ├── create.tsx           # Match creator form
    │       ├── [id].tsx             # Room lobby & participant management
    │       └── chat.tsx             # Real-time room chat
    ├── components/                  # 🧩 Reusable UI widgets
    │   └── ui/
    │       ├── location-picker-modal.tsx # Google Places autocomplete modal
    │       └── sport-icon.tsx            # Dynamic sport icon badges
    ├── constants/                   # 🎨 Color tokens, dark/light themes, typography
    ├── context/                     # 🌐 Location and onboarding state providers
    ├── hooks/                       # 🪝 Custom hooks (theme, color scheme)
    └── services/                    # 🔌 Backend & 3rd-party services
        ├── supabase.ts              # Supabase client singleton
        ├── data.service.ts          # Match, roster, and profile queries
        └── location-search.service.ts # Google Places & Geocoding integrations
```

---

## 🔐 Environment Variables

Create a `.env` or `.env.local` file in the project root:

```env
# Clerk Authentication
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_clerk_publishable_key
CLERK_SECRET_KEY=sk_test_your_clerk_secret_key

# Supabase Backend & Database
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_public_key

# Google Maps Platform (Places API & Geocoding API)
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
```

> [!TIP]
> Use [.env.example](file:///home/pw0n6139/projects/PlayMate/.env.example) as an interactive reference with direct links to developer consoles.

---

## 💾 Database & Migrations

PlayMate utilizes **Supabase PostgreSQL** with Row-Level Security (RLS) and Realtime WebSocket replication.

<details>
<summary><strong>🔍 Click to view core database schema & relationships</strong></summary>

```sql
-- Cities supported by the platform
cities (id, name, slug, is_active, latitude, longitude)

-- Sports catalogue (Football, Cricket, Badminton, Tennis, etc.)
sports (id, name, slug, icon, is_active)

-- App users synced with Clerk authentication IDs
users (id, clerk_id, email, phone_number, full_name, avatar_url, is_age_verified, selected_city_id, onboarding_completed)

-- Player sports and skill evaluations (Beginner, Intermediate, Advanced)
user_sports (id, user_id, sport_id, skill_level)

-- Host game rooms
rooms (id, host_id, host_name, sport, sport_name, title, venue_name, date_text, time_text, players_needed, spots_filled, skill_level, latitude, longitude, status)

-- Player registrations and host approvals (pending, approved, rejected)
room_members (id, room_id, user_id, user_name, user_avatar, skill_level, status)

-- Real-time match chat log
room_messages (id, room_id, user_id, user_name, user_avatar, is_host, text, created_at)
```

To initialize your database, simply copy the contents of [`supabase/migrations/20261016_full_schema.sql`](file:///home/pw0n6139/projects/PlayMate/supabase/migrations/20261016_full_schema.sql) and execute it inside the **Supabase Dashboard SQL Editor**.
</details>

---

## 💻 Developer Command Palette

```bash
# Start local Metro bundler
npm start

# Run on Android emulator / device
npm run android

# Run on iOS simulator (macOS required)
npm run ios

# Run web-compatible preview
npm run web

# Lint code quality
npm run lint

# Validate TypeScript typings
npx tsc --noEmit

# Diagnose project dependencies
npx expo-doctor
```

---

## 🚀 EAS Cloud Build

This repository is pre-configured for **EAS Build** (`eas.json`). Generate standalone builds without requiring local Android Studio or Xcode setups:

```bash
# 1. Install EAS CLI globally if not present
npm install -g eas-cli

# 2. Authenticate with Expo
npx eas-cli login

# 3. Build standalone Android APK for distribution & internal testing
npx eas-cli build --platform android --profile preview

# 4. Trigger production build
npx eas-cli build --platform all --profile production
```

> [!IMPORTANT]
> This project leverages **Continuous Native Generation (CNG)**. Do not manually modify native files in `/android` or `/ios`. All native modifications should be managed via [`app.json`](file:///home/pw0n6139/projects/PlayMate/app.json) plugins.

---

## 🛠️ Troubleshooting Guide

<details>
<summary><strong>1. Clerk authentication warning on boot</strong></summary>

If you see:
```
[Clerk] Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY in environment variables.
```
- Ensure `.env` or `.env.local` is present in the workspace root.
- Restart Metro with cleared cache: `npx expo start -c`.
</details>

<details>
<summary><strong>2. Emulator GPS shows default coordinates (0.0, 0.0)</strong></summary>

- **Android Studio Emulator:** Click the three dots `...` in the emulator sidebar -> **Location** -> Enter latitude `28.6139` and longitude `77.2090` (Delhi NCR) -> Click **Send**.
- **iOS Simulator:** In the system top bar: **Features** -> **Location** -> Select **Custom Location...**.
</details>

<details>
<summary><strong>3. Native DateTimePicker issues in Expo Go</strong></summary>

`@react-native-community/datetimepicker` requires native bindings. Run `npx expo install --fix` to verify SDK 57 compatibility, or use an EAS development build (`npm run android` / `npm run ios`).
</details>

---

## 🤝 Contributing & Community

Contributions, issues, and feature ideas are warmly welcome!
1. Fork the Project.
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`).
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`).
4. Push to the Branch (`git push origin feature/AmazingFeature`).
5. Open a Pull Request.

---

<div align="center">

Made with ❤️ for sports lovers everywhere.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

</div>
