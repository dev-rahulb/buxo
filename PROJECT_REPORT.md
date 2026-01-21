
# A PROJECT REPORT ON
# FinTrack: OFF-LINE PERSONAL FINANCE MANAGER

## SUBMITTED FOR THE PARTIAL FULFILLMENT OF THE DEGREE OF
## MASTER OF COMPUTER APPLICATIONS (MCA)

---

# TABLE OF CONTENTS
1. [Abstract](#abstract)
2. [Introduction](#1-introduction)
3. [System Analysis](#2-system-analysis)
    - [Existing System](#21-existing-system)
    - [Proposed System](#22-proposed-system)
4. [System Design](#3-system-design)
    - [Architecture](#31-system-architecture)
    - [Database Design](#32-database-design-er-schema)
5. [Implementation Details](#4-implementation-details)
    - [Technology Stack](#41-technology-stack)
    - [Key Modules](#42-key-modules)
6. [Testing](#5-testing)
7. [Screenshots](#6-screenshots)
8. [Conclusion & Future Scope](#7-conclusion-and-future-scope)
9. [References](#8-references)

---

## ABSTRACT
In an era where digital privacy is paramount, **FinTrack** offers a robust, privacy-first solution for personal finance management. Unlike conventional apps that store sensitive financial data on cloud servers, FinTrack operates entirely offline. It leverages **SQLite** for local data persistence, ensuring that user data never leaves the device. The application allows users to track income, manage expenses, set category-wise budgets, and visualize spending habits through interactive charts. This project demonstrates the capability of modern mobile frameworks (**React Native**) to build secure, high-performance, and offline-capable applications.

---

## 1. INTRODUCTION

### 1.1 Purpose
The purpose of FinTrack is to provide users with a simple, secure, and accessible tool to manage their daily finances without the fear of data breaches, server downtime, or unwanted data tracking.

### 1.2 Scope
The scope of this project extends to any Android/iOS user looking for a personal ledger. It covers:
- Expense and Income tracking.
- Budget creation and monitoring.
- Graphical representation of financial health.
- Data retention on the local device.

### 1.3 Objectives
- To develop a cross-platform mobile application using **React Native**.
- To implement **Local Storage** using SQLite for data privacy.
- To create an intuitive **UI/UX** with React Native Paper.
- To provide **Real-time insights** into spending patterns.

---

## 2. SYSTEM ANALYSIS

### 2.1 Existing System
Most existing finance apps (e.g., Walnut, Mint) rely heavily on cloud synchronization.
- **Disadvantages:**
    - Requires constant internet connection.
    - Potential security risks with banking SMS data stored on third-party servers.
    - Privacy concerns regarding user spending habits being sold to advertisers.

### 2.2 Proposed System
FinTrack proposes a "Local-First" architecture.
- **Advantages:**
    - **Zero Latency:** No API calls to remote servers; operations are instant.
    - **Privacy:** Data resides only on the user's phone.
    - **Offline Usage:** Full functionality without internet.

---

## 3. SYSTEM DESIGN

### 3.1 System Architecture
The app follows a modern component-based architecture:
- **Presentation Layer:** React Native Screens (Dashboard, Add Transaction, Statistics).
- **Logic Layer (ViewModel):** Zustand Stores (manages app state and logic).
- **Data Layer:** SQLite Database Service (handles SQL queries and persistence).

### 3.2 Database Design (ER Schema)
The system uses a relational SQLite database.

**Table: `categories`**
- `id` (INTEGER, PK): Unique ID.
- `name` (TEXT): Name of the category (e.g., Food, Travel).
- `type` (TEXT): 'income' or 'expense'.
- `monthly_budget` (REAL): Budget limit.

**Table: `transactions`**
- `id` (INTEGER, PK): Unique ID.
- `amount` (REAL): Transaction value.
- `description` (TEXT): Note about transaction.
- `date` (TEXT): ISO Date string.
- `category_id` (INTEGER, FK): Links to `categories`.
- `type` (TEXT): 'income' or 'expense'.

---

## 4. IMPLEMENTATION DETAILS

### 4.1 Technology Stack
- **Frontend Framework:** React Native (Expo SDK 50+).
- **Language:** JavaScript (ES6+).
- **Database:** `expo-sqlite` (Embedded SQL engine).
- **State Management:** `zustand` (Lightweight state management).
- **UI Library:** `react-native-paper` (Material Design).
- **Charts:** `react-native-chart-kit` (SVG-based visualization).
- **Icons:** `react-native-vector-icons` (MaterialCommunityIcons).

### 4.2 Key Modules
1.  **Dashboard Module:** Displays current balance, total income, total expense, and recent transactions. It uses a `LinearGradient` for a visually appealing summary card.
2.  **Add Transaction Module:** A form with validation to enter amount, description, and select a category.
3.  **Statistics Module:** Aggregates data by category and displays a Pie Chart for visual analysis of spending distribution.
4.  **Budget Module:** Allows users to set monthly limits for each category and visually warns them (color coding) if they exceed the budget.

---

## 5. TESTING

The application underwent the following testing phases:
- **Unit Testing:** Individual components (e.g., `AddTransaction` button, `CategoryItem`) were tested for rendering.
- **Integration Testing:** Verified that adding a transaction correctly updates the Dashboard balance and the Statistics chart.
- **Compatibility Testing:** Tested on Android Emulator (Pixel 4 API 33) and physical mid-range Android devices to ensure layout responsiveness.

---

## 6. SCREENSHOTS

*(Note: In the actual report, include screenshots here)*

1.  **Home Screen:** Shows Total Balance card and Recent Transactions list.
2.  **Add Transaction:** Modal popup with keypad and category selector.
3.  **Statistics:** Pie Chart showing "Food" vs "Travel" vs "Utilities".
4.  **Settings:** Options to clear data and manage budget goals.

---

## 7. CONCLUSION AND FUTURE SCOPE

### Conclusion
FinTrack successfully fulfills the requirement for a secure, offline, and user-friendly expense manager. By bypassing reliance on cloud services, it guarantees user privacy—a critical feature for financial applications. The use of React Native ensures code reusability across platforms.

### Future Scope
- **Export to PDF/Excel:** Allow users to export monthly reports.
- **Biometric Lock:** Add Fingerprint/FaceID authentication for app access.
- **Multi-Currency Support:** For international travelers.
- **Backup & Restore:** Optional encrypted local backup to Google Drive.

---

## 8. REFERENCES

1.  **React Native Documentation:** https://reactnative.dev/
2.  **Expo Documentation:** https://docs.expo.dev/
3.  **React Native Paper:** https://callstack.github.io/react-native-paper/
4.  **SQLite Tutorial:** https://www.sqlite.org/index.html
