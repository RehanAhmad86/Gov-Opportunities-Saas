# Government Benefits & Opportunities Discovery SaaS

> **MANDATORY INSTRUCTIONS FOR DEVELOPERS & AI AGENTS:**  
> This `README.md` is the **complete, single source of truth** for the product, business rules, strict free-data/scraping policies, full 17-category taxonomy, UI sections, database design, and step-by-step execution workflow.  
> **Follow every rule here strictly:**
> - **Do not** build consultancy, consultant routing, or application-submission services.
> - **Do not** use paid data providers (no Candid, no paid grant/data subscriptions).
> - **Do not** implement everything at once or skip ahead to payments/AI—work **one category (`01`–`17`) and one section at a time** in the exact order specified in [Section 13: Step-by-Step Build Workflow](#13-step-by-step-build-workflow).

---

## 1. Product Vision, Problem & Competitive Differentiation

A centralized, subscription-based **Government Benefits & Opportunities Discovery SaaS Platform**.

### The Core Problem
OECD 2026 research highlights that citizens and organizations still have to navigate disconnected government services, repeatedly provide the same information, and discover benefits on their own. Specifically:
1. Governments offer hundreds of programmes across disconnected departments and levels.
2. People and businesses often do not know which services, benefits, rebates, or grants they qualify for (for example, Code for America reports nearly 7 million Americans eligible for SNAP do not participate).
3. Even when discovered, requirements and application procedures are complicated and fragmented.
4. Applicants do not know which documents are required.
5. People miss deadlines, renewals, and financial assistance.
6. Different agencies maintain completely different portals and eligibility rules.

### The Product
A single, verified discovery and organization platform where any user—individual, family, student, homeowner, business, nonprofit, senior, veteran, or farmer—enters their location and circumstances (or browses directly) to:
1. Discover relevant government programmes, benefits, rebates, grants, and free services across **17 categories**.
2. Understand clear eligibility requirements and potential assistance amounts.
3. Access structured **required-document checklists** and step-by-step official application guidance.
4. Save, download/export reports & checklists, compare programmes side by side, self-track applications, and receive deadline/renewal alerts.
5. Click directly through to **official government portals** to apply.

### Existing Competitors & Our Differentiation
| Platform | What It Does | Gap / How We Differentiate |
|---|---|---|
| **USA.gov Benefit Finder** | Government benefits discovery | Discovery only; lacks unified multi-category workspace, saved/comparison/export tools, and personalized ongoing tracking |
| **Benefits.gov** | Legacy portal *(retired/redirected to USA.gov)* | Historical reference only—do not rely on it as an active primary source |
| **MyFriendBen** | Benefits screening & referral across multiple states | Primarily screening/referral; lacks full cross-category discovery (business, rebates, legal, training, NGOs) and ongoing user document/deadline management |
| **Findhelp** | Finds local social support programmes | Lacks structured multi-category government compliance/funding discovery, exports, and AI matching/comparisons |
| **Grants.gov** | Federal competitive grant listings | Focused on federal grants only; misses benefits, rebates, local services, and user-friendly checklists/eligibility explanations |
| **LandedMoney** | Independent multi-category benefits discovery | Opportunity to win on verified accuracy, 3-level US coverage (federal/state/local), document checklists, exports, and deep AI research/matching |

---

## 2. Strict Product Boundaries (Non-Negotiable Rules)

1. **NO Consultancy & NO Consultant Marketplace:**
   - Do **not** build "Request Assistance" forms for human grant writers or RFP consultants.
   - Do **not** hire, manage, or route leads to external consultants or agencies.
   - Do **not** offer managed application-writing services.
2. **NO Submitting Applications on Users' Behalf:**
   - The platform never submits government applications or guarantees eligibility/funding approval.
   - Official government websites remain the final authority.
3. **NO Unclaimed-Money-Only Pivot:**
   - This is a full multi-category government benefits, rebates, training, legal aid, housing, healthcare, and funding discovery SaaS—not an unclaimed-money-only site.
4. **NO Generic Directory or Generic AI Chatbot:**
   - Never build a shallow link list or generic wrapper; every listing must have verified structure, eligibility, documents, dates, status, source URLs, and verification dates.

---

## 3. Target Audiences & Geographic Rollout

### Target User Types
Users can browse or filter the platform by profile/role:
- **Ordinary Individuals**
- **Families & Parents**
- **Students & Researchers**
- **Homeowners & Renters**
- **Small Businesses & Startups**
- **Nonprofits & NGOs**
- **Senior Citizens & Retirees**
- **Persons with Disabilities & Veterans**
- **Farmers & Rural Operators**

### Geographic Market Assessment & Rollout Strategy
We will **not** target every country on day one because jurisdictions, legal systems, and data maintenance vary considerably. Instead, we build an international-ready database schema, **launch with the USA first**, and expand later.

| Market | Strategic Assessment | Rollout Priority |
|---|---|---|
| **USA** | Best initial opportunity due to highly fragmented federal, state, county, and city systems | **Phase 1 (Launch Market)** |
| **New Zealand** | Worth researching for specific underserved public/community services | **Phase 2+ (Expansion)** |
| **Australia** | Good market, though existing tools (e.g., ABLIS for business permits) are developed; must differentiate beyond basic finders | **Phase 2+ (Expansion)** |
| **United Kingdom** | Attractive, though established GOV.UK digital services create strong competition | **Phase 2+ (Expansion)** |
| **Europe (EU)** | Large market, but multiple languages, countries, and legal systems increase expansion complexity | **Phase 3 (Later Expansion)** |

### USA 3-Level Government Coverage (All Three Required)
1. **Level 1 — Federal Government:** Nationwide programmes administered by federal agencies (Grants.gov, SAM.gov, HUD, USDA, DOE, SBA, HHS, DOL, VA, EPA, etc.).
2. **Level 2 — State Government:** State-specific programmes across all 50 states (state rebates, housing aid, childcare subsidies, state Medicaid/CHIP variations, state grants).
3. **Level 3 — County & City / Local Government:** Local programmes often absent from federal portals (Public Housing Authorities, city utility relief, property tax relief, local community grants, local business incentives), discovered starting from the USA.gov State & Local Government Directory and open-data portals.

---

## 4. Six Core Platform Principles

1. **No unnecessary category restrictions:** Every relevant government assistance category and optional subsection has a clear home.
2. **Verified information:** Official government sources are the authority for every programme.
3. **No duplicate listings:** Deduplicate across sources so the same programme is not shown repeatedly.
4. **Location-based discovery:** Users see programmes matched to their country, state, county, and city.
5. **Regular updates:** Expired, closed, and locally waitlisted opportunities are tracked and never shown as open.
6. **Subscription-based access:** All categories remain browsable; paid plans unlock deeper AI intelligence, personalization, exports, and monitoring.

---

## 5. Complete 17 Categories & Subsections

Every category below has its own dedicated section on the site, with optional subsections so **nothing is missed or left out**:

| # | Category | Subsections & Full Coverage |
|---|---|---|
| **01** | **Financial Assistance** | Cash assistance (TANF), food assistance (SNAP, WIC), low-income support, family payments, emergency financial aid, utility emergency relief, federal & state tax credits (EITC, Child Tax Credit) |
| **02** | **Housing Assistance** | Rental assistance, Housing Choice Vouchers (Section 8), public housing, affordable housing, first-time homebuyer programmes (grants & loans), mortgage & foreclosure assistance, homelessness & shelter support |
| **03** | **Healthcare & Medical Support** | Public health coverage (Medicaid, CHIP, Medicare), ACA Health Insurance Marketplace assistance, free/low-cost health centres (HRSA), medical assistance, prescription assistance, dental care, mental health services, preventive healthcare |
| **04** | **Childcare & Family Support** | Childcare subsidies (CCDF), Head Start, parental benefits, maternity & paternity support, child benefits, family assistance, foster & adoption support, nutrition & school meal programmes |
| **05** | **Energy & Utility Assistance** | Solar incentives & tax credits, electricity & gas bill assistance (LIHEAP), home insulation & Weatherization Assistance Program (WAP), energy efficiency & heat pump/appliance rebates, heating & cooling programmes |
| **06** | **EV & Transportation Incentives** | Electric vehicle (EV) tax credits & state rebates, vehicle incentives, home charger & charging infrastructure support, public transportation subsidies, clean vehicle & fleet incentives |
| **07** | **Education & Scholarships** | Tuition assistance, scholarships, student grants (Pell Grants), free education programmes, student loan forgiveness & repayment programmes, academic research funding |
| **08** | **Free Training & Skill Development** | Vocational training, WIOA workforce development, apprenticeships, professional certifications, digital skills, trade skills, free government-funded courses & bootcamps |
| **09** | **Legal Assistance** | Free civil legal aid (LSC), eviction & housing legal support, family legal services, immigration legal assistance, consumer & justice legal programmes |
| **10** | **Business Grants & Funding** | Small business grants, startup funding, SBIR/STTR innovation funding, SBA loan programmes *(explicitly distinguished from grants)*, expansion support, business tax incentives, rural business grants |
| **11** | **Nonprofit & NGO Funding** | Federal & state nonprofit grants, community development grants, charitable programmes, arts/humanities/science/research grants, social impact funding, free foundation-direct opportunities *(clearly labeled separately from government programmes)* |
| **12** | **Employment & Unemployment Support** | Unemployment benefits/insurance, job-seeker career assistance (CareerOneStop), employment training, wage support/subsidies, re-employment & workforce programmes |
| **13** | **Agriculture & Rural Development** | Farm grants, agricultural subsidies, farm loans (FSA), conservation funding (NRCS), rural business support, rural housing grants, farming equipment assistance, rural development funding, crop & disaster relief |
| **14** | **Environment & Sustainability** | Environmental grants (EPA), renewable energy & climate funding, conservation programmes, water & recycling rebates, clean technology & green business incentives |
| **15** | **Senior Citizens & Retirement Benefits** | Social Security retirement, pension assistance, senior benefits, elderly healthcare (Medicare), senior property tax relief, senior nutrition & caregiver support, retirement support, age-related concessions |
| **16** | **Disability & Veterans Support** | SSDI & SSI disability benefits, survivor benefits, VA healthcare, GI Bill & veteran education, VA housing & home loans, veteran financial, business & caregiver support |
| **17** | **Other Government & Community Services** | Disaster relief (FEMA), emergency food & community assistance (e.g., 211-verified programmes — *labeled clearly when non-governmental*), public services, community programmes, consumer assistance/rebates, special state & city initiatives |

---

## 6. User Dashboard & Site Sections

| Section | Function |
|---|---|
| **Explore** | Discover, search, and filter all opportunities across categories, locations, audience types, assistance types, and status |
| **For You** | Personalized recommendations matched to the user's profile |
| **Categories** | Structured hub for all 17 categories and their subsections |
| **Saved** | Save/bookmark interesting opportunities for quick access |
| **Downloads** | Access downloaded reports, eligibility summaries, and document checklists |
| **Eligibility** | Check potential eligibility requirements and view AI eligibility breakdowns |
| **Compare** | Side-by-side comparison of benefits, eligibility, amounts, and deadlines |
| **Alerts** | Notifications for new matching opportunities, closing deadlines, and renewal reminders |
| **Applications** | User self-tracking of their own application status, notes, and outstanding tasks |
| **Profile** | Personal, household, homeowner, student, business, or nonprofit profile information |
| **Subscription** | Manage monthly plan and billing *(implemented in Phase D)* |

### Standard Opportunity / Programme Detail Page Fields
Every listed item must follow one consistent, verified information structure:
1. **Programme / Opportunity Name & Description**
2. **Entity Type Badge:** `Programme` vs. `Opportunity` vs. `Service Provider`
3. **Source Classification Label:** `Official Government` vs. `Nonprofit / Community` vs. `Private Foundation`
4. **Government Department / Responsible Authority**
5. **Geographic Location:** Country, State, County / City, Government Level
6. **Who Can Apply / Target Audience**
7. **Assistance Type:** Grant, Rebate, Tax Credit, Loan, Voucher, Cash Assistance, Free Service, Training, Legal Aid
8. **Benefit Amount / Financial Assistance** *(if published)*
9. **Eligibility Requirements & Income Limits**
10. **Required Documents Checklist**
11. **Application Opening & Closing Dates + Status** (`Open`, `Upcoming`, `Closed`, `Ongoing`, `Local Waitlist Closed`)
12. **Step-by-Step Application Procedure**
13. **Official Government Application Link**
14. **Official Source Link & Last-Verified Date**
15. **User Actions:** Save, Download/Export, Compare, Self-Track

---

## 7. Subscription Tiers & AI Capabilities *(Implemented Later in Phase D)*

**Tier Strategy:** Keep all 17 categories open to browse from Basic upward. Differentiate plans via **AI intelligence, research depth, personalization, monitoring, exports, and saved limits**.

### Monthly Plans
| Feature | Basic — **$9/mo** *(Core Access)* | Professional — **$29/mo** *(AI-Powered, Recommended)* | Premium — **$49/mo** *(Advanced AI Experience)* |
|---|---|---|---|
| **Categories & Browsing** | Browse all 17 categories & subsections, search & explore | Everything in Basic | Everything in Professional |
| **Details & Links** | Basic programme details, basic eligibility, official gov links | Detailed programme info + useful supporting gov links | Detailed funding/benefit analysis + deep checklists |
| **AI Search** | — | AI-powered natural-language search + advanced filters | Deep AI research across official sources & programmes |
| **AI Eligibility & Matching** | — | AI eligibility matching + explanations of missing requirements | Comprehensive eligibility analysis & cross-category matching |
| **Recommendations** | — | Personalized recommendations ("For You") | Cross-category & proactive opportunity discovery |
| **Compare** | — | Programme comparisons | AI-powered multi-programme comparisons |
| **Saved Opportunities** | Limited saved items | Expanded saved limit | **Unlimited saved opportunities** |
| **Downloads & Exports** | — | Downloadable reports & checklists | **Complete/advanced downloads & exports** |
| **Alerts & Monitoring** | — | Personalized alerts & deadline/renewal reminders | **Custom opportunity monitoring & priority notifications** |

### The 7 AI Capabilities (Professional & Premium)
1. **AI Search:** Natural-language search (e.g., *"I'm a homeowner in California. I want to install solar panels. What government assistance can I receive?"* → returns federal/state/local utility solar rebates, tax credits, eligibility conditions, estimated amounts, deadlines, and official links).
2. **AI Matching:** Matches programmes to user/business profile circumstances.
3. **AI Eligibility:** Explains why a user may or may not qualify and highlights missing requirements.
4. **AI Research:** Gathers deeper structured details from official government sources (Premium depth).
5. **AI Comparison:** Compares benefits, eligibility rules, required documents, and deadlines side by side.
6. **AI Recommendations:** Suggests related or overlooked programmes across categories.
7. **AI Alerts:** Monitors changes and notifies users when matching new opportunities open or deadlines approach.

---

## 8. Strict Free-Data & Scraping Policy (MANDATORY)

### 10 Working Rules for Data Acquisition
1. **No paid third-party data providers.**
2. **No Candid subscriptions.**
3. **No paid grant or data databases.** *(Hosting, DB, AI inference, and email are normal operational infra, but data acquisition must remain \$0.)*
4. **Prefer official free government APIs** wherever available.
5. **Use official government bulk datasets and downloads** (CSV, JSON, XML, spreadsheets) wherever possible.
6. **Build our own scrapers only where permitted** (verify Terms of Service, `robots.txt`, licensing/reuse permissions, and rate limits before scraping; follow GSA responsible scraping guidance).
7. **Never scrape prohibited sites or bypass controls:**
   - **SAM.gov explicitly prohibits automated web scraping** in its terms—use SAM.gov official APIs and extracts only.
   - Never bypass authentication, paywalls, CAPTCHAs, or access restrictions.
8. **Use free nonprofit and community directories only as supplementary sources**, clearly labeled separately from government programmes.
9. **Maintain official source URLs and `lastVerifiedAt` dates** on every record.
10. **Never publish an expired or locally closed opportunity as currently open.**

### Three-Entity Data Integrity Distinction
Our database must strictly separate three different entities:
1. **Programme:** A continuously operating government scheme (e.g., Medicaid, SNAP, Section 8).
2. **Opportunity:** A specific funding call or rebate window with opening/closing dates.
3. **Service Provider:** A local agency or organization administering access (e.g., a local Public Housing Agency).
   - *Critical example:* A federal housing voucher **Programme** may be `Ongoing`, while a local PHA **Service Provider** has `Local Waitlist Closed`. Both statuses must be tracked accurately.

---

## 9. US Free Data-Source Master Directory & Priorities

**Target Milestone:** Build a verified **US Government Data Sources Master Registry** covering **100+ free sources** (federal departments, all 50 state portals, county/city open-data portals, housing authorities, healthcare/energy/training/legal/business/agriculture/veteran agencies).

### Initial Implementation Priority Order
| Priority | Data Source | Main Coverage |
|---|---|---|
| **1** | **USA.gov** (`usa.gov`) | Benefits discovery across categories & State/Local Directory |
| **2** | **SAM.gov Assistance Listings** (`alpha.sam.gov` / `sam.gov`) | Federal assistance programmes (API/extracts only—no scraping) |
| **3** | **Grants.gov** (`grants.gov`) | Federal competitive grant opportunities |
| **4** | **HUD** (`hud.gov`) | Public housing, vouchers, rental assistance, PHA directory, Find Shelter |
| **5** | **USDA** (`usda.gov`, `rd.usda.gov`, `fns.usda.gov`, `farmers.gov`, `fsa.usda.gov`, `nrcs.usda.gov`) | Food (SNAP/WIC), agriculture, conservation, rural housing & business |
| **6** | **HHS / ACF / CMS** (`medicaid.gov`, `healthcare.gov`, `medicare.gov`, `hrsa.gov`, `acf.hhs.gov`, `childcare.gov`) | Healthcare, CHIP, Medicaid state overviews, childcare & family support |
| **7** | **DOE / DSIRE** (`energy.gov`, `dsireusa.org`, `afdc.energy.gov`, `WAP`, `LIHEAP`) | Energy, solar, insulation, utility relief, EV incentives *(DSIRE offers a free API)* |
| **8** | **StudentAid.gov / Dept. of Education** (`studentaid.gov`, `ed.gov`) | Pell Grants, student aid, federal education programmes |
| **9** | **SBA** (`sba.gov`) | Small business loans & targeted funding *(distinguish loans vs. grants clearly)* |
| **10** | **DOL / CareerOneStop** (`dol.gov`, `careeronestop.org`, `apprenticeship.gov`) | Employment, unemployment finder, training, CareerOneStop Web APIs |
| **11** | **LSC / LawHelp / DOJ** (`lsc.gov`, `lawhelp.org`, `justice.gov`) | Free civil legal aid providers & justice programmes |
| **12** | **State & Local Portals** (`usa.gov/state-local-governments`, state/city open-data portals) | Regional & municipal opportunities |

### Additional Free Infrastructure & Specialized Sources
- **Data.gov Catalog API** (`data.gov`, `catalog.data.gov`, `resources.data.gov/catalog-api`) — free dataset metadata discovery across federal, state, local, and tribal portals (free registered API key; links to source datasets).
- **api.data.gov** (`api.data.gov`) — shared free federal API gateway used by 25 agencies for 450+ APIs.
- **Federal Register API** (`federalregister.gov/developers/documentation/api/v1`) — surfaces new rules and programme announcements before standard portals update.
- **USAspending.gov** (`usaspending.gov`) — historical government awards and funding history.
- **US Census API** (`census.gov/data/developers.html`) — demographic/geographic context *(not a standalone eligibility oracle)*.
- **IRS** (`irs.gov/credits-deductions`, IRS Exempt Organizations Business Master File & Tax Exempt Organization Search) — tax credits and nonprofit entity/filing records *(foundation grants must be sourced from direct foundation websites and labeled separately from government programmes)*.
- **Nonprofit & Research Grants:** NEH (`neh.gov/grants`), NEA (`arts.gov/grants`), NSF (`nsf.gov/funding`).
- **Seniors, Disability & Veterans:** Social Security (`ssa.gov`), Veterans Affairs (`va.gov`), Administration for Community Living (`acl.gov`).
- **Environment:** EPA (`epa.gov`).
- **Community Directories (Supplementary Only):** `211.org` *(non-governmental community assistance; must be clearly labeled separately from government programmes)*.

---

## 10. System Architecture & MongoDB Blueprint

### 6-Layer Data Acquisition Architecture
```text
1. Free Public Sources (Official APIs · CSV/JSON/XML Downloads · Permitted Public Scrapers)
   ↓
2. Data Collection Engine (API Connectors · Bulk Importers · ToS-Checked Scrapers)
   ↓
3. Processing & Verification (Cleaning · Deduplication · Categorisation · Official Source Verification)
   ↓
4. Central MongoDB Database (Programmes · Opportunities · Service Providers · Source Registry)
   ↓
5. Discovery, Eligibility & AI Engine (Filters · Checklists · AI Search/Matching/Comparison)
   ↓
6. Next.js SaaS Platform ($9 Basic · $29 Professional · $49 Premium)
```

### Standard Opportunity / Programme Record Fields (MongoDB)
Every record ingested from any department normalizes into a unified structure:
- `title`, `slug`, `summary`, `description`
- `entityType`: `'programme' | 'opportunity' | 'service_provider'`
- `sourceClassification`: `'government' | 'nonprofit_community' | 'private_foundation'`
- `category` (`01`–`17`), `subcategory`, `tags`
- `department` (responsible government authority)
- `geography`: `{ country, state, county, city, level: 'federal' | 'state' | 'county' | 'city' }`
- `audienceTypes`: `string[]` (`individual`, `family`, `student`, `homeowner`, `business`, `nonprofit`, `senior`, `disability`, `veteran`, `farmer`)
- `assistanceType`: `'grant' | 'rebate' | 'tax_credit' | 'loan' | 'voucher' | 'cash' | 'free_service' | 'training' | 'legal_aid'`
- `benefitAmount`: `{ displayText, minAmount, maxAmount, currency }`
- `eligibility`: `{ summary, criteria, incomeRequirements }`
- `requiredDocuments`: `string[]`
- `applicationProcedure`: `string[]`
- `dates`: `{ openDate, closeDate, isOngoing, renewalPeriod }`
- `status`: `'open' | 'upcoming' | 'closed' | 'ongoing' | 'waitlist_closed'`
- `officialApplicationUrl`, `officialSourceUrl`
- `sourceRegistryId`, `lastVerifiedAt`, `updateFrequency`
- `categorySpecificData`: flexible typed metadata finalized per category in `docs/categories/`

### Source Registry Record Fields (MongoDB)
Every tracked free data source records:
- `sourceName`, `department`, `sourceType` (`'api' | 'download' | 'scraper'`)
- `cost`: `'free'` *(enforced)*
- `categoriesCovered`, `geographicCoverage`
- `authRequirement` (`'none' | 'free_api_key'`)
- `usageRestrictions` (ToS, `robots.txt`, license notes, scraping allowed boolean)
- `endpointOrUrl`, `updateFrequency`, `lastSuccessfulSyncAt`
- `dataQualityStatus`: `'verified' | 'needs_review'`

---

## 11. Tech Stack & Project Structure

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript (strict mode)
- **Styling:** Tailwind CSS
- **Database:** MongoDB + Mongoose (`mongodb`, `mongoose`)

```text
gov-opportunities-saas/
├── docs/
│   └── categories/            # Finalized specs for Categories 01..17
├── public/                    # Static assets
├── src/
│   ├── app/
│   │   ├── api/               # Next.js API route handlers
│   │   ├── layout.tsx         # Root layout
│   │   └── page.tsx           # Home entry
│   ├── components/
│   │   ├── categories/        # Category-specific UI components
│   │   ├── layout/            # Navigation, header, footer, shells
│   │   └── ui/                # Reusable UI primitives
│   ├── config/                # Category definitions & app config
│   ├── lib/
│   │   └── db/
│   │       └── mongodb.ts     # Cached Mongoose connection helper
│   ├── models/                # MongoDB / Mongoose schemas
│   ├── services/
│   │   └── ingestion/         # Free API, dataset, and permitted scraper connectors
│   └── types/                 # Shared TypeScript interfaces
├── .env.example               # MONGODB_URI & MONGODB_DB_NAME template
├── AGENTS.md                  # Next.js version-specific agent rules
├── next.config.ts
├── package.json
└── tsconfig.json
```

---

## 12. Local Setup & Verification

1. Copy `.env.example` to `.env.local` and configure MongoDB:
   ```bash
   MONGODB_URI=mongodb://localhost:27017/gov_opportunities_saas
   MONGODB_DB_NAME=gov_opportunities_saas
   ```
2. Install dependencies & run the dev server:
   ```bash
   npm install
   npm run dev
   ```
3. Verify TypeScript & production build:
   ```bash
   npx tsc --noEmit
   npm run build
   ```

---

## 13. Step-by-Step Build Workflow (How We Proceed)

**Do not skip ahead or implement all categories at once.** Follow this exact sequence:

### Phase 1 — Finalize Categories One by One (`01` through `17`)
For **each single category** in order (`01` Financial Assistance → `17` Other Government & Community Services), finalize and document in `docs/categories/<nn>-<slug>.md`:
1. **Subsections & Coverage:** Exact programmes, benefits, and opportunities covered across Federal, State, and Local levels.
2. **Exact Free Data Sources:** Exact API endpoints, bulk downloads, or ToS/`robots.txt`-verified public portals (zero paid sources).
3. **What Data to Display:** Standard fields + any category-specific fields (e.g., household size, FPL/income limit, tax credit vs. cash vs. voucher).
4. **Where & How to Display It:** Listing cards, category filters, checklists, status badges, and detail page layout.

### Phase 2 — Finalize Global Site Sections & Layouts
Once all 17 categories are finalized, design each site section one by one:
1. Main Navigation & 17-Category Hub (plus Audience Type views)
2. Explore & Search Listing Page
3. Opportunity / Programme Detail Page
4. User Workspace (Saved, Downloads/Exports, Compare, Alerts, Self-Tracked Applications, Profile)

### Phase 3 — Core Implementation (MongoDB + Free Ingestion + Basic UI)
1. Implement MongoDB Mongoose schemas (`src/models/`) & Source Registry.
2. Build free API, bulk dataset, and permitted scraper ingestion pipelines (`src/services/ingestion/`).
3. Build core Next.js discovery pages, filters, checklists, and user workspace features.

### Phase 4 — AI Features & Subscription Billing (`$9` / `$29` / `$49`)
1. Implement the 7 AI capabilities (AI Search, Matching, Eligibility, Research, Comparison, Recommendations, Alerts).
2. Implement user authentication, subscription tiers (`$9` / `$29` / `$49`), feature gating, and billing.

---

**Current Status:** Project scaffolded and verified (`Next.js 16 + TypeScript + Tailwind + MongoDB`).  
**Immediate Next Step:** Finalize **Category 01: Financial Assistance** using the 4-part template in Phase 1.

---

## 14. Domain Names (Purchase Later)

Two shortlisted domain options — purchase when ready (Namecheap, Porkbun, or Cloudflare Registrar for lowest cost):

| Domain | Why It Works |
|---|---|
| **`findgovaid.com`** *(preferred)* | Most SEO-friendly, very literal — people search "find gov aid"; easy for organic discovery |
| **`grantandaid.com`** *(alternative)* | Covers both grants and general aid, strong brand feel |

> **Note:** Check availability before purchasing. Both were available as of this conversation. Keep `.com` — do not substitute with expensive alternatives.
