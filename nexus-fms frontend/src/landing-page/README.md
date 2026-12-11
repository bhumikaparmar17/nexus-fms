# Nexus Facilities Management Services - Landing Page Website

This directory (`src/landing-page/`) contains the complete website landing page created directly from the 18 reference screenshots of **Nexus FMS** (`www.nexusfms.com`).

All code is fully self-contained inside `src/landing-page/` and does **not** touch or alter any existing portal or maintenance code.

---

## 📸 Pages & Features Replicated from Screenshots

| Screenshot Image | Page / Component | Key Content & Features |
|---|---|---|
| **2.46.27 AM** | `HomePage.jsx` | Hero with van, 20+ years stats, 5 services cards, Why Choose Us, About summary, SafeContractor approved badge, Client testimonials slider, Before & After gallery grid. |
| **2.47.18 AM** | `AboutPage.jsx` | 20+ Years experience headline, two technicians hero, blue stats bar (20+, 500+, 50%, 100%), Mission Statement, 4 Why Choose Us cards, Service Areas & boiler photo. |
| **2.49.42 AM** | `HandymanPage.jsx` | Smiling handyman with orange apron, checklist of services, benefits of handyman, 3 detailed services (General repairs, Painting & decorating, Minor plumbing & electrical), 14 Handyman FAQs. |
| **2.50.22 AM** | `EstateAgentsPage.jsx` | 4-step workflow (01 to 04), "Our Devotion to Estate Agents" with To Let boards photo, Agent testimonial by Pete Dobleday, Estate agent FAQ accordion. |
| **2.50.59 AM** | `LandlordsPage.jsx` | 3 Reason cards (Peace Of Mind, Save Time & Money, Preventative Maintenance), Landlord statutory FAQ accordion. |
| **2.51.35 AM** | `CommercialPage.jsx` | Commercial facilities overview, 8 core service bullets, engineer photo, Commercial PPM FAQ accordion. |
| **2.52.13 AM & 3.00.09 AM** | `SolarEVPage.jsx` | Solar PV installation, EV Charger installation, Battery storage units, clean energy FAQ accordion. |
| **2.53.00 AM** | `EmergencyPage.jsx` | 24/7 Rapid response banner, handshake photo, dark navy emergency card, rapid attendance badge, direct 0121 769 1767 calling, Emergency FAQ accordion. |
| **2.53.33 AM** | `BlogPage.jsx` | 5 articles with author avatars, read times, views, comments, and like counts. Clicking an article opens the full single post page. |
| **3.01.36 AM** | `BlogPostPage.jsx` | Full single article: "What Do Residential Property Maintenance Services Include in Birmingham?", Quick Answer, Table of Contents, 7 full sections, UK Maintenance Cost table, Solihull case study, comment box, recent posts. |
| **2.54.10 AM** | `FaqPage.jsx` | Full FAQ page with real-time search box ("Looking for something?"), category filter tabs, 23 questions with expand/collapse and social sharing. |
| **2.54.43 AM** | `ContactPage.jsx` | Contact info (phone, email, 4 Pritchett Street Birmingham), interactive booking form with date picker and service checkboxes, embedded interactive Birmingham map. |
| **2.55.49 AM** | `PrivacyPolicyPage.jsx` | Full UK GDPR & Data Protection Act 2018 policy, rights, data retention. |
| **2.56.45 AM** | `TermsPage.jsx` | Complete 13-clause Maintenance Agreement terms and conditions. |
| **2.58.26 AM** | `CsrPolicyPage.jsx` | Corporate Social Responsibility policy (employees, bribery, gifts, environmental). |
| **2.59.14 AM** | `SlaveryStatementPage.jsx` | Modern Slavery Act 2015 statement. |
| **2.59.47 AM** | `EnvironmentalPage.jsx` | Environmental policy on waste reduction, digital workflows, and fleet emissions. |
| **All Images** | `ChatWidget.jsx` | Floating **"✨ Chat with Nexus"** pill with red notification dot. Opens an interactive AI assistant that answers questions, quotes, and emergency triage. |
| **All Images** | `QuoteModal.jsx` | Interactive popup modal for 30-second free quotes and booking appointments. |
| **All Images** | `Footer.jsx` | 4-column footer with contact details, opening hours, quick links, useful links, and official accreditation badges (PQS Health & Safety, PQS PAS91 Bronze, ISO 45001:2018, ICO). |

---

## 🚀 How to Use

### 1. In this Vite React App
To preview or route to this landing page in this existing repository, you can simply add a route in `src/routes/AppRoutes.jsx` (if you choose to):

```jsx
import LandingPage from '../landing-page';

// Add route:
<Route path="/landing/*" element={<LandingPage />} />
// or for root path:
<Route path="/" element={<LandingPage />} />
```

Or render it anywhere:
```jsx
import LandingPage from './landing-page';

export default function MyComponent() {
  return <LandingPage initialPage="home" />;
}
```

### 2. In Next.js (App Router - Next.js 13/14/15)
Copy the `src/landing-page` folder into your Next.js project's `components/` or `src/` directory.

In Next.js `app/page.jsx` or `app/page.tsx`:
```jsx
import LandingPage from '@/landing-page';

export default function Page() {
  return <LandingPage />;
}
```
All interactive components have `'use client';` declared at the top, making them 100% compatible with Next.js Server & Client components!

### 3. In Next.js (Pages Router)
In `pages/index.jsx`:
```jsx
import LandingPage from '../src/landing-page';

export default function Home() {
  return <LandingPage />;
}
```
