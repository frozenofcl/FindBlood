# FindBlood 🩸

> **Find blood. Save lives.**

A Tamil Nadu-focused blood donation and blood availability platform connecting **blood seekers, donors, hospitals, and blood banks**, powered by **React + TypeScript + Vite + Supabase** and ready for **Vercel** deployment.

---

## 📌 Overview

**FindBlood** streamlines blood discovery across all 38 districts of Tamil Nadu during normal and emergency medical situations. The platform ranks compatible donors and verified hospital/blood bank inventories using medical blood compatibility rules, district/city proximity, and urgency — enforced at the database layer via PostgreSQL Row Level Security (RLS).

---

## ✨ Key Features

- **Location-Aware Matching Engine (PostgreSQL RPCs)**: `find_matching_donors` and `find_matching_blood_banks` score compatible donors and verified facilities using the medical ABO/Rh compatibility matrix, district/city proximity, and urgency multipliers.
- **Privacy-First Data Protection (RLS)**: Public search queries a masked `donor_directory` projection (`display_name` only). Private user profiles, emails, phone numbers, and street areas are strictly protected by Row Level Security.
- **Consent-Based Donor Connection**: Authenticated seekers can send in-app connection requests (`request_donor_connection`) and blood request alerts without exposing private donor contact details.
- **Hospital & Blood Bank Inventory Manager**: Atomic inventory updates (`batch_update_inventory`) with live timestamps (`last_updated`) and admin verification workflow.
- **Real-Time Notifications**: Live in-app alerts via PostgreSQL triggers and Supabase Realtime for nearby compatible requests, donor responses, and verification updates.
- **Tamil Nadu Coverage**: Pre-seeded with all 38 districts of Tamil Nadu, 118 cities/towns, 57 verified hospitals, and 7 verified blood banks.

---

## 🛠 Tech Stack

### Frontend
- **Framework**: React 19 + TypeScript + Vite
- **Styling**: Tailwind CSS + Custom Healthcare Design System (`#DC2626`, `#991B1B`)
- **Icons**: Lucide React
- **Client SDK**: `@supabase/supabase-js` (`2.120.0`)

### Backend (Supabase)
- **Database**: PostgreSQL 17 with Row Level Security (RLS) on all public tables
- **Authentication**: Supabase Auth (Email + Password, email confirmation, password recovery)
- **Business Logic**: `SECURITY INVOKER` PostgreSQL RPCs + `private` schema triggers
- **Realtime**: Supabase Realtime (`notifications`, `blood_inventories`)

---

## 📁 Project Architecture

```text
FindBlood/
├── public/                # Static public assets
├── src/
│   ├── components/        # Navbar, Footer, NotificationDrawer, AuthModal
│   ├── context/           # Supabase AuthContext & useAuth hook
│   ├── lib/               # Typed Supabase browser client
│   ├── services/          # Supabase Data API, Auth & RPC wrapper
│   ├── types/             # App & generated Supabase database types
│   ├── views/             # LandingPage, FindBloodPage, CreateRequestPage, Dashboards
│   ├── App.tsx
│   └── main.tsx
├── supabase/
│   ├── migrations/        # Ordered PostgreSQL schema, RLS, triggers, and RPC migrations
│   └── seed.sql           # Idempotent Tamil Nadu districts, cities, hospitals & blood banks
├── .env.example
├── index.html
├── package.json
├── vite.config.ts
└── vercel.json            # Root Vercel SPA & security header configuration
```

---

## 🚀 Quick Start & Deployment

### 1. Local Development

```bash
npm ci
cp .env.example .env.local
# Fill VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local
npm run dev
```

Visit **`http://localhost:5173/`**.

### 2. Vercel Deployment

1. Import the repository in **Vercel** (root directory).
2. Add the two **public client** environment variables in Vercel Project Settings -> Environment Variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
3. In **Supabase Dashboard -> Authentication -> URL Configuration**, add your production Vercel domain (`https://<your-app>.vercel.app/**`) to **Site URL** and **Redirect URLs** so signup confirmation and password reset links work seamlessly.
4. *(Optional)* To promote an initial administrator account after signing up, update `public.profiles` via the Supabase SQL Editor:
   ```sql
   update public.profiles set role = 'ADMIN', is_verified = true where email = 'your-admin@example.com';
   ```

---

## 🔒 Privacy & Safety Statement

> **FindBlood is a software coordination platform connecting voluntary blood donors, seekers, hospitals, and blood banks. It does not provide medical advice or determine medical eligibility for blood donation.**

- Donor personal contact information is never exposed on public endpoints.
- Clinical eligibility and blood transfusion screening are performed strictly by qualified medical personnel at licensed hospitals.

---

## 📜 License

Distributed under the MIT License. Built for public welfare in Tamil Nadu.


<hr>

<p align="center">
  <a href="https://frozenn.in">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/frozenofcl/Archive/main/frozen-dark.svg">
      <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/frozenofcl/Archive/main/frozen-light.svg">
      <img alt="Frozen" src="https://raw.githubusercontent.com/frozenofcl/Archive/main/frozen-light.svg">
    </picture>
  </a>
</p>

<hr>
