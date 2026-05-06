# 📡 ডিশ বিলিং সিস্টেম
### Cable & Dish Billing Management System

A complete **Bengali-language** dish/cable TV billing management system built with HTML, CSS, and JavaScript — powered by Firebase Firestore for real-time data sync.

---

## 🌐 Live Demo
> **GitHub Pages URL:** `https://<your-username>.github.io/dish-billing/`

---

## ✨ Features

- 👨‍💼 **Admin Panel** — Manage customers, bills, packages, areas
- 🔧 **Lineman View** — Area-based bill collection
- 👤 **Customer Portal** — View own bills & submit complaints
- 🔔 **Real-time Notifications** — Firebase-powered complaint alerts
- 📱 **SMS Service** — Send billing reminders
- 📊 **Reports & Analytics** — Monthly revenue charts
- 📦 **Package Management** — Create/edit service packages
- 🗺️ **Area Management** — Zone-based organization
- 💾 **Firebase Firestore** — Cloud data storage & sync
- 📱 **Responsive Design** — Works on mobile & desktop

---

## 🗂️ File Structure

```
dish-billing/
├── index.html    ← Main HTML structure
├── style.css     ← All styles & responsive design
├── app.js        ← All JavaScript & Firebase logic
└── README.md     ← This file
```

---

## 🚀 Deploy on GitHub Pages (Free)

### Step 1 — Create GitHub Repository
1. Go to [github.com](https://github.com) → **New repository**
2. Name it: `dish-billing`
3. Set to **Public**
4. Click **Create repository**

### Step 2 — Upload Files
1. Click **"uploading an existing file"**
2. Drag & drop: `index.html`, `style.css`, `app.js`, `README.md`
3. Click **Commit changes**

### Step 3 — Enable GitHub Pages
1. Go to repository **Settings** → **Pages**
2. Under **Source**, select `Deploy from a branch`
3. Branch: `main` / Folder: `/ (root)`
4. Click **Save**
5. ✅ Your site will be live in ~1 minute!

---

## 🔑 Login Credentials

| Role | Username | Password |
|------|----------|----------|
| Admin | `admin` | `admin123` |
| Lineman | `lineman` | `line123` |
| Customer | (mobile number) | `1234` |

---

## 🔧 Firebase Configuration

The app uses Firebase Firestore for cloud data storage. The config is in `app.js`. To use your own Firebase project, replace the `firebaseConfig` object with your own credentials from the [Firebase Console](https://console.firebase.google.com/).

---

## 📄 License
Free to use for personal and commercial purposes.
