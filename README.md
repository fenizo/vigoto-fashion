# Vigoto Fashion 🛍️

A full-stack e-commerce web app for fashion — built with React, Node.js, and SQLite.

## Tech Stack

- **Frontend** — React 18 + TypeScript + Vite + Tailwind CSS
- **Backend** — Node.js + Express + TypeScript
- **Database** — sql.js (SQLite, file-based, zero setup)
- **Auth** — JWT + bcryptjs
- **Uploads** — Multer (product images, logos, review photos)

## Features

- Product catalogue with categories, search, filters
- Product detail with image gallery, size picker, reviews + photos, delivery pincode check
- Cart, Wishlist, Checkout with UPI payment
- Coupon system
- Admin panel — Products, Orders, Categories, Banners, Users, Analytics, Settings
- Analytics — page views, funnel tracking, visitor IPs, payment page visitors

## Quick Start (Windows)

1. Install **Node.js 18+**
2. Double-click `SETUP-AND-RUN.bat` (first time only — installs deps & builds)
3. After that, use `START.bat` to launch
4. Open [http://localhost:4000](http://localhost:4000)

### Default Accounts

| Role  | Email            | Password  |
|-------|------------------|-----------|
| Admin | admin@vigoto.com | Admin@123 |
| User  | user@test.com    | Test@123  |

## Project Structure

```
vigoto-react/
├── client/          # React 18 + Vite frontend
│   ├── src/
│   │   ├── pages/   # Home, Products, ProductDetail, Cart, Checkout...
│   │   ├── components/
│   │   ├── context/ # AppContext (user, cart, wishlist, toast)
│   │   └── api/
│   └── dist/        # Production build served by Express
├── server/          # Express + TypeScript backend
│   ├── src/
│   │   ├── routes/  # auth, products, cart, orders, reviews, analytics...
│   │   ├── middleware/
│   │   └── db.ts    # sql.js SQLite with auto-migration
│   └── uploads/     # User-uploaded images (product / logo / reviews)
├── START.bat
└── SETUP-AND-RUN.bat
```

## Admin Panel

Visit [http://localhost:4000/admin](http://localhost:4000/admin) and log in as admin.
