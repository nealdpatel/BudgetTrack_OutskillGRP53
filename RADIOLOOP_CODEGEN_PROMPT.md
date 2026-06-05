# RadioLoop v1.3 — Code Generation Prompt

> **How to use:** Paste this entire file into your VS Code AI assistant (GitHub Copilot Chat, Claude, Cursor, etc.) as your build prompt. Work phase by phase. Reference `RADIOLOOP_FUNCTIONAL_SPEC.md` for full field definitions and `RADIOLOOP_REQUIREMENTS.md` for stakeholder context. Do not skip phases or combine them.

---

## SYSTEM CONTEXT

Build a modern React + TypeScript web application called **RadioLoop** — an enterprise internal operations tool for tracking 5G radio assets across their full lifecycle, team custody handoffs, site deployments, and field operations workflows.

This is a production-quality internal ops app. It must be highly usable, responsive, accessible, and maintainable. All code must be TypeScript with no `any` types without explicit justification. No new npm dependencies beyond the approved stack.

---

## 1. Tech Stack (exact — no substitutions)

```
Vite + React + TypeScript
Tailwind CSS + shadcn/ui
react-router-dom
@tanstack/react-query   ← include simulated latency (150–400ms) + proper invalidation
lucide-react
D3                      ← minimum two charts: geographic map + status donut
Web Crypto API          ← PBKDF2 password hashing (no external auth library)
LocalStorage            ← all persistence for MVP
No new dependencies
```

---

## 2. Product Goals

RadioLoop tracks two asset categories:

1. **Deployed field assets** — radios actively installed at a live 5G site
2. **Non-deployed assets** — spare, warehouse, lab, repair, vendor/OEM, damaged, transit, retired

The app must manage:
- Asset identity (serial number, MAC address, vendor)
- Current lifecycle status + current physical location
- Team ownership and individual assignment
- Movement history / chain of custody
- Site associations (current and historical)
- Role-gated intake workflow submissions
- Project-based work orders per site activity type
- Build-cycle deployment forecasting
- Deployment campaign progress tracking
- Photo URL links per site (external storage reference)
- CSV import from SiteTracker site inventory exports
- Full audit trail across all key actions
- In-app notifications with role-targeted delivery

---

## 3. Hard Business Rules (enforce in code — never bypass)

1. `assetId` must always equal `radioSerialNumber`. Set both from the same value on creation.
2. Every asset requires: `assetId`, `radioSerialNumber`, `fieldAssetMacAddress`, `currentStatus`, `currentLocation`, `ownerTeam`.
3. Unique constraints (enforce before write): `assetId`, `radioSerialNumber`, `fieldAssetMacAddress`, `siteId` (for active site assignment).
4. CSV import: reject rows with blank serial. Log reason. Continue batch.
5. CSV import: reject rows with blank MAC. Log reason. Continue batch.
6. CSV import: default `ownerTeam` to `5G Ops Team` for all `On-Air` rows.
7. CSV import: skip duplicate serials/MACs. Log reason. Never upsert in MVP.
8. CSV re-import of the same file must produce zero new records (idempotent).
9. Field pull must clear `Site.activeAssetSerial` and close the `SiteAssociationHistory` record.
10. Field pull with no replacement: set `Site.needsRevisit = true`, `Site.siteStatus = Inactive`.
11. Field pull with replacement serial: create replacement `RadioAsset`, open new `SiteAssociationHistory`, update `Site.activeAssetSerial`, auto-generate `Project` of type `RMA-Replacement`.
12. OEM repaired (same serial): MAC may be updated; validate new MAC for uniqueness; write audit event `OemRepairedMacUpdated`.
13. OEM replaced (new serial): lock old serial (`isLocked = true`, `status = Locked`); create new `RadioAsset`; link via `replacesSerial` / `replacedBySerial`; write audit event `OemReplacementLinkage`.
14. Decommission — Return to Spares: asset → `In Spares` or `In Warehouse`; clear `Site.activeAssetSerial`; set site status `Inactive` or `Cancel`.
15. Decommission — Mark for Removal: asset → `Pulled from Field`; set `Site.needsRevisit = true`; generate logistics notification.
16. Assigning an asset to a site that already has an `activeAssetSerial` is blocked. UI must warn and require prior asset to be formally pulled first.
17. Status transitions outside the allowed matrix (Section 6 below) require a Management override with reason (min 10 chars). Enforce in code.
18. `Locked` assets cannot change status without Management override.
19. `Retired` assets have no permitted transitions. Block all attempts.
20. New site provisioning auto-generates a `Project` of type `Install`.
21. Decommission intake auto-generates a `Project` of type `Decommission`.
22. Management override writes both an `AuditEvent` and a `MovementStatusHistory` record with `isManagementOverride: true`.

---

## 4. Status Model

### 4.1 Site Operational Status
Values: `Pending` | `On-Air` | `Inactive` | `Cancel` | `Test Site` | `Decommissioned`

> This is SEPARATE from asset lifecycle status and asset location. Never conflate them.

### 4.2 Asset Lifecycle Status (13 values)
`Available` | `Deployed` | `Locked` | `Pulled from Field` | `In Warehouse` | `In Lab` | `Sent to Vendor` | `Returned from OEM` | `In Repair` | `In Spares` | `Damaged` | `In Transit` | `Retired`

### 4.3 Allowed Status Transitions (enforce as a state machine)

```
Available         → Deployed, In Lab, In Transit, In Repair, In Spares
Deployed          → Pulled from Field, Locked
Pulled from Field → In Warehouse, In Transit, Damaged, In Spares
In Warehouse      → In Lab, Sent to Vendor, In Spares, Available, In Transit
In Lab            → In Warehouse, Sent to Vendor, Available, Damaged
Sent to Vendor    → Returned from OEM
Returned from OEM → In Warehouse, In Lab
In Repair         → In Warehouse, Returned from OEM
In Spares         → Available, In Lab, In Transit
In Transit        → In Warehouse, In Lab, Deployed
Damaged           → In Repair, Retired
Locked            → (Management override only)
Retired           → (Terminal — block all transitions)
```

Implement this as a `ALLOWED_TRANSITIONS` map. All status-change code paths must check it before writing.

### 4.4 Current Location Values
`Field` | `Warehouse` | `Lab` | `Vendor/OEM` | `Logistics/Spares` | `Transit` | `Unknown`

---

## 5. Data Models

Implement all entities in a typed `types.ts` file. Use `localStorage` via a typed storage layer (`storage.ts`). All writes must go through this layer so React Query invalidation is consistent.

### RadioAsset
```ts
{
  assetId: string                  // equals radioSerialNumber
  radioSerialNumber: string        // unique
  fieldAssetMacAddress: string     // unique; normalize on write
  assetVendor: string
  currentStatus: AssetStatus
  currentLocation: AssetLocation
  ownerTeam: string
  assignedTo?: string
  linkedSiteId?: string            // current active site
  replacedBySerial?: string
  replacesSerial?: string
  isLocked: boolean
  notes?: string
  importBatchId?: string
  createdAt: string
  updatedAt: string
}
```

### Site
```ts
{
  siteId: string                   // unique
  siteName: string
  siteStatus: SiteStatus
  region: string
  market: string
  marketAndCluster?: string
  location?: string
  city: string
  county?: string
  zipCode: string
  lat?: number
  lng?: number
  siteDescription?: string
  nodeId?: string
  usm?: string
  activeAssetSerial?: string
  needsRevisit: boolean
  photoStorageUrl?: string
  photoUrlAddedBy?: string
  photoUrlAddedAt?: string
  photoUrlNotes?: string
  createdAt: string
  updatedAt: string
}
```

### MovementStatusHistory
```ts
{
  movementId: string
  assetId: string
  fromStatus?: AssetStatus
  toStatus: AssetStatus
  fromLocation?: AssetLocation
  toLocation: AssetLocation
  fromOwnerTeam?: string
  toOwnerTeam: string
  movedBy: string
  movedAt: string
  source: string                   // e.g. 'FieldPullIntake' | 'ManualOverride' | 'CsvImport'
  relatedIntakeId?: string
  notes?: string
  isManagementOverride: boolean
  overrideReason?: string
}
```

### SiteAssociationHistory
```ts
{
  associationId: string
  assetId: string
  siteId: string
  associatedAt: string
  disassociatedAt?: string         // null = still active
  associatedBy: string
  disassociatedBy?: string
  disassociationReason?: string    // 'FieldPull' | 'Decommission' | 'Swap' | 'Damage' | 'Other'
}
```

### User
```ts
{
  userId: string
  email: string                    // unique
  passwordHash: string             // PBKDF2 via Web Crypto
  displayName: string
  role: UserRole
  isEnabled: boolean
  createdAt: string
  lastSignInAt?: string
}
```

### Project
```ts
{
  projectId: string
  templateId: string
  projectType: ProjectType         // 'Install'|'RMA-Replacement'|'Decommission'|'ROW-Pole'|'Macro-Pole'
  siteId: string
  assignedTeam?: string
  assignedTo?: string
  status: 'Open' | 'InProgress' | 'PendingReview' | 'Closed'
  completedChecklist: { itemId: string; completedBy: string; completedAt: string; notes?: string }[]
  linkedAssets: string[]
  createdBy: string
  createdAt: string
  updatedAt: string
  closedAt?: string
  notes?: string
}
```

### ProjectTemplate
```ts
{
  templateId: string
  templateName: string
  projectType: ProjectType
  checklistItems: { itemId: string; label: string; roleRequired?: UserRole; isPhotoRequired: boolean }[]
  requiredDocTypes: string[]
  defaultOwnerTeam?: string
  version: number
  isActive: boolean
  createdBy: string
  createdAt: string
  updatedAt: string
}
```

### DeploymentForecast
```ts
{
  forecastId: string
  forecastName: string
  region: string
  market: string
  targetSiteCount: number
  forecastedAssetCount: number
  estimatedStartDate: string
  estimatedEndDate: string
  linkedCampaignId?: string
  status: 'Draft' | 'Committed' | 'InProgress' | 'Complete'
  createdBy: string
  createdAt: string
  updatedAt: string
  notes?: string
}
```

### DeploymentCampaign
```ts
{
  campaignId: string
  campaignName: string
  region: string
  market: string
  targetSiteCount: number
  linkedForecastId?: string
  linkedSiteIds: string[]
  status: 'Planning' | 'Active' | 'Complete' | 'Cancelled'
  startDate: string
  targetEndDate: string
  actualEndDate?: string
  createdBy: string
  createdAt: string
  updatedAt: string
}
```

### Intake Records (WarehouseIntake, LabTesting, OemRepair, OemReturn, DecomIntake)
Full field definitions in `RADIOLOOP_FUNCTIONAL_SPEC.md` Section 5.6–5.10.

### AuditEvent
```ts
{
  auditId: string
  eventType: string                // see audit catalog below
  actorUserId: string
  actorRole: UserRole
  targetEntityType: string
  targetEntityId: string
  description: string
  before?: object
  after?: object
  isManagementOverride: boolean
  overrideReason?: string
  createdAt: string
}
```

### Notification
```ts
{
  notificationId: string
  recipientUserId?: string
  recipientRole?: UserRole         // role-broadcast if no specific user
  type: string
  title: string
  body: string
  linkedEntityType?: string
  linkedEntityId?: string
  isRead: boolean
  createdAt: string
}
```

### CsvImportBatch
```ts
{
  batchId: string
  importedBy: string
  importedAt: string
  fileName: string
  totalRows: number
  created: number
  skippedDuplicates: number
  rejectedBlankSerial: number
  rejectedBlankMac: number
  rejectedOther: number
  status: 'Complete' | 'Partial' | 'Failed'
  rowErrors: { rowNumber: number; reason: string; rawData: object }[]
}
```

---

## 6. Auth, Roles & Authorization

### Auth implementation
- Local auth only. No SSO, no third-party library.
- Hash passwords with Web Crypto PBKDF2 + random salt. Store `{ hash, salt }`.
- On sign-in: derive hash from entered password + stored salt; compare.
- Session stored in `localStorage` as `{ userId, role, displayName }`.
- Sign-up creates a user with `role: 'Field Ops'` by default. Management role must be granted by another Management user in Admin.

### Roles
`Field Ops` | `Warehouse` | `Lab/Transport Eng` | `Asset Mgmt` | `Management`

### Route guards
- All protected routes: redirect unauthenticated users to `/signin`.
- Management-only routes: render a friendly **Not Authorized** page for all other roles.
- Disabled users (`isEnabled: false`): block sign-in with clear error.

### Permission enforcement
Implement a `usePermission(permission: string): boolean` hook. Check permissions before rendering action buttons and before processing form submissions. Never rely on UI-only guards for writes.

Key permission groups (full matrix in `RADIOLOOP_FUNCTIONAL_SPEC.md` Section 4):
- CSV import, admin, template management → Management only
- Warehouse intake → Warehouse, Asset Mgmt, Management
- Lab/OEM intakes → Lab/Transport Eng, Asset Mgmt, Management
- Field pull, decommission, site assign → Field Ops, Asset Mgmt, Management
- Forecast create/edit → Asset Mgmt, Management
- Photo URL add/edit → Field Ops, Asset Mgmt, Management

---

## 7. Routes

### Public
```
/signin
/signup
```

### Protected (all authenticated roles)
```
/dashboard
/assets
/assets/:serial
/sites
/sites/new
/sites/:siteId
/sites/:siteId/assign
/intake
/intake/field-pull
/intake/warehouse
/intake/lab
/intake/oem-ship
/intake/oem-return
/intake/decommission
/projects
/projects/:projectId
/forecasting
/forecasting/:forecastId
/campaigns
/campaigns/:campaignId
/map
/notifications
```

### Management only
```
/assets/import
/admin
/admin/users
/admin/assets
/admin/audit
/admin/templates
/admin/import/photos    ← placeholder page only
```

### Fallback
```
/404                    ← unmatched routes
/not-authorized         ← role mismatch
```

---

## 8. Required Features

### Dashboard (`/dashboard`)
- **KPI cards (top row):** Total deployed assets, available pool count, sites On-Air, sites needing revisit, open projects, active campaigns.
- **D3 geographic chart:** US map with sites as color-coded markers by `siteStatus`. Click a marker → side panel with site summary + link to site detail. Filter controls for region, market, status. Bundle a static US GeoJSON/TopoJSON file — no external map library.
- **D3 status donut chart:** Asset count per lifecycle status. Click a slice → navigates to `/assets` pre-filtered to that status.
- **Recent activity feed:** Last 20 `MovementStatusHistory` events. Each row: serial link, from/to status, actor, timestamp.
- **Active campaign cards:** Name, completion percentage (On-Air sites / target), status badge. Link to campaign detail.
- **Approaching forecast alert:** Show forecasts with `estimatedStartDate` within 7 days as highlighted cards.

### Asset List (`/assets`)
- Fast table with columns: Serial, MAC, Site ID, Site Name, Site Status, Lifecycle Status, Location, Owner Team, Assigned To, Vendor, Last Updated.
- Full-text search: serial, MAC, site name.
- Multi-filter: status, location, owner team, region, vendor.
- Sort on all columns.
- Export filtered view to CSV.
- Row click → asset detail.

### Asset Detail (`/assets/:serial`)
Sections: Asset Summary · Site/Deployment Context · Lifecycle Status & Location · Ownership · Movement History (timeline) · Intake Records · OEM Records · Notes · Audit Events.

### Sites List (`/sites`)
Table: Site ID, Site Name, Status, Region, Market, Active Asset Serial, Needs Revisit flag, City, Last Updated.
Search by Site ID, name, city. Filter by status, region, market. Needs Revisit badge indicator.

### New Site (`/sites/new`)
Two-step form:
1. Site details: Site Name, Region, Market, City, Zip, Node ID, USM, Description.
2. Asset assignment: optional at creation; searchable picker filtered to `Available` pool; Quick Scan button (BarcodeDetector API with graceful degradation for unsupported browsers).

On save: create site with `siteStatus: Pending`, auto-generate `Project` of type `Install` from active Install template. If asset assigned: transition `Available → Deployed`, write `SiteDeploymentEvent`, open `SiteAssociationHistory`, write audit event.

### Site Detail (`/sites/:siteId`)
Sections:
1. Summary + status + edit button
2. Active Asset card (or "Assign Asset" button if none)
3. Projects (linked; with status badges)
4. Movement History
5. Site Association History
6. **Photos section:**
   - If `photoStorageUrl` set: render a prominent **"View Site Photos ↗"** button that opens the URL in a new tab.
   - If not set: render placeholder: *"No photos linked. Add a photo URL or import photos when available."*
   - Inline "Add/Edit Photo Link" form for authorized roles: URL input (validate format) + optional notes. Save writes `photoStorageUrl`, writes audit event `SitePhotoUrlUpdated`.
   - Below the link section: a static, permanently visible, clearly labeled disabled banner: *"Bulk photo import from SiteTracker export is not yet available."* — this is a placeholder for a future feature, not a hidden element.
7. Documents
8. Audit Events

### Assign Asset to Site (`/sites/:siteId/assign`)
- Searchable `Available` asset picker, pre-filtered by region.
- Quick Scan button (BarcodeDetector; falls back gracefully).
- Confirmation screen: asset summary + site summary side by side before committing.
- On confirm: `Available → Deployed`, location `→ Field`, `SiteDeploymentEvent` written, `SiteAssociationHistory` opened, `Site.activeAssetSerial` set, audit event written.
- Block if site already has `activeAssetSerial`: show warning modal requiring prior asset to be pulled first.

### Intake Forms

**Field Pull (`/intake/field-pull`)**
- Serial (scan or type), site auto-populated, pull reason.
- Toggle: "Is a replacement unit being installed?"
- **Path A (no replacement):** asset `Deployed → Pulled from Field`, site `Inactive + needsRevisit = true`, site association closed, notification generated.
- **Path B (with replacement):** pulled asset `Deployed → Pulled from Field`, new asset created at `Deployed`/`Field`, `Site.activeAssetSerial` updated, new `SiteAssociationHistory` opened, `Project` of type `RMA-Replacement` auto-generated.

**Warehouse Intake (`/intake/warehouse`)**
Serial, from custody (structured), to custody, condition, custody note.
Transition: `In Warehouse` + `Warehouse` location.

**Lab Intake (`/intake/lab`)**
Serial, source location, next hop, test type.
Transition: `In Lab` + `Lab` location.

**OEM Ship (`/intake/oem-ship`)**
Serial, vendor name, tracking number, ship date.
Transition: `Sent to Vendor` + `Vendor/OEM` location.

**OEM Return (`/intake/oem-return`)**
Outcome toggle: Repaired / Replaced.
- Repaired: optional MAC update (validate uniqueness; write `OemRepairedMacUpdated` audit event if changed). Transition: `Returned from OEM`.
- Replaced: lock old serial; create new `RadioAsset`; link via `replacesSerial`/`replacedBySerial`; write `OemReplacementLinkage` audit event.

**Decommission (`/intake/decommission`)**
Site ID, asset serial (auto-populated), decom reason, disposition (Return to Spares / Mark for Removal).
- Return to Spares: asset → `In Spares`/`In Warehouse`; site cleared + `Inactive`/`Cancel`.
- Mark for Removal: asset → `Pulled from Field`; site `needsRevisit = true`; logistics notification.
Both paths: auto-generate `Project` of type `Decommission`, close `SiteAssociationHistory`.

### Projects & Templates

**Template Admin (`/admin/templates`) — Management only**
CRUD for `ProjectTemplate`. Each template has: name, type, checklist items (label, required role, photo-required flag), required doc types, default owner team.
Deactivating a template does not affect existing open projects.

**Project List (`/projects`)**
Table: type badge, site, status, assigned team, created date. Filter by type, status, team.

**Project Detail (`/projects/:projectId`)**
Summary · Role-gated checklist (complete buttons only show for correct role) · Linked assets · Notes · Documents · Audit events.
Project close requires all required checklist items completed.

### Forecasting (`/forecasting`)
- List view: forecast cards with status, region, market, target count, date range.
- Detail view: summary + Forecast vs. Actuals comparison (forecasted asset count vs. actual `Deployed` count in same region/market over the date range) + linked campaign card.
- Create/edit form: name, region, market, target site count, forecasted asset count, start/end dates, optional campaign link, notes.
- Scope: Build cycle only in MVP.

### Campaigns (`/campaigns`)
- List: cards with name, region, completion bar (On-Air count / target), status badge.
- Detail: summary + site table with live `siteStatus` + notes.

### Map (`/map`)
- D3 US geographic projection. Markers per site, color-coded by `siteStatus`.
- Marker click → side panel with site summary, active serial, needs-revisit flag, link to site detail.
- Filter panel: region, market, status.
- Use bundled static GeoJSON/TopoJSON + a bundled zip-to-lat/lng lookup JSON file. No external API calls. No new map library.

### Admin (`/admin`)
- **Users (`/admin/users`):** Table of all users, enable/disable toggle, edit role. Write audit events on changes.
- **Assets (`/admin/assets`):** Full asset list with Management override action. Override modal: reason field (min 10 chars, validated). Writes `AuditEvent` + `MovementStatusHistory`.
- **Audit Log (`/admin/audit`):** Paginated table: timestamp, actor, role, event type, entity type, entity ID, description. Filter by event type, actor, date range. Export to CSV.
- **Photo Import (`/admin/import/photos`):** Render a static placeholder card: *"Bulk photo import from SiteTracker export is not yet available."* No functionality. Management-gated route.

### Notifications
- Header bell icon with unread count badge.
- Dropdown: 5 most recent unread + "Mark All Read" + "View All" link.
- Full list at `/notifications`.

**Notification triggers:**
| Trigger | Recipient |
|---|---|
| Site marked Needs Revisit | Asset Mgmt, Management |
| Replacement asset created | Asset Mgmt |
| OEM return received | Lab/Transport Eng |
| Forecast start date within 7 days | Asset Mgmt, Management |
| CSV import completed | Importing user |
| Management override occurred | Asset Mgmt |
| Asset in `Sent to Vendor` > 30 days | Asset Mgmt, Management |
| Decom: asset pending pickup | Warehouse |
| Project checklist completed | Management |
| Project status → PendingReview | Management |

---

## 9. CSV Import (`/assets/import`)

### Required Headers
```
Site Name, FieldAsset Serial Number, Site Status, Region, Market,
Market & Cluster, Location, City, County, Zip Code, Site ID,
Site Description, Node ID, USM, Asset Vendor, FieldAsset MAC Address
```

### Import Steps
1. Validate all required headers present. Reject file if missing.
2. Normalize serial (trim, uppercase) and MAC (trim, uppercase, colon-separated).
3. For each row:
   - Blank serial → reject, log `BlankSerial`, continue.
   - Blank MAC → reject, log `BlankMAC`, continue.
   - Duplicate serial or MAC → skip, log `DuplicateSerial` / `DuplicateMAC`, continue.
   - Valid → create `RadioAsset` + `Site` records. If `siteStatus = On-Air`, set `ownerTeam = '5G Ops Team'`.
4. Write `CsvImportBatch` record.
5. Write audit event `CsvImportCompleted`.
6. Write notification to importing user with summary counts.

### Preview Step (UX — before committing)
Show a table: row number, serial, MAC, action (Will Create / Skip / Reject), reason.
Display totals. User confirms to commit or cancels. Only write records after confirmation.

### Idempotency
Match on `assetId` (serial) + `fieldAssetMacAddress`. Same file re-imported = zero new records.

---

## 10. Audit Event Catalog

Implement a `writeAudit(event: Partial<AuditEvent>)` utility. Call it from every action below.

```
UserSignIn · UserSignOut · UserCreated · UserRoleChanged · UserEnabled · UserDisabled
AssetCreated · AssetUpdated · AssetStatusChanged · AssetLocationChanged
AssetLocked · AssetRetired
SiteCreated · SiteStatusChanged · SiteNeedsRevisit · SitePhotoUrlUpdated
AssetAssignedToSite · AssetPulledFromSite
FieldPullSubmitted · WarehouseIntakeSubmitted · LabIntakeSubmitted
OemShipSubmitted · OemReturnSubmitted · OemRepairedMacUpdated · OemReplacementLinkage
DecommissionSubmitted · ReplacementAssetCreated
ManagementOverride
CsvImportCompleted
ProjectCreated · ProjectStatusChanged · ProjectChecklistItemCompleted · ProjectClosed
ForecastCreated · ForecastStatusChanged
CampaignCreated · CampaignStatusChanged
```

---

## 11. UX & Accessibility Requirements

- Single light theme. No dark mode in MVP.
- Vibrant but enterprise-clean design. Gradient ambient shell background on the app layout.
- Strong visual hierarchy: clear section headers, consistent card spacing, status badge color system (define once, use everywhere).
- `animate-pulse` skeleton loaders on all data-loading states.
- Every list/table has a designed empty state — no blank views.
- Every major view handles error state with a message and retry option.
- All form submits show a loading indicator; submit buttons disabled during submission.
- Visible focus rings on all interactive elements.
- `aria-label` on every icon-only button.
- Full keyboard navigation throughout the app.
- All buttons have real `onClick` handlers. No placeholder `() => {}` handlers in delivered code.
- Mobile-responsive: intake forms and asset assignment optimized for portrait phone screens.
- Toast notifications for form success/failure.
- Confirmation modals for all destructive actions and management overrides.

---

## 12. Non-Functional Requirements

- LocalStorage only for persistence. No IndexedDB, no backend, no external APIs in MVP.
- React Query: consistent key naming (`['assets']`, `['sites']`, `['asset', serial]`, etc.). Invalidate on every write.
- Simulated latency: wrap all storage reads in a 150–400ms random delay to validate loading states.
- No `any` types without an inline `// eslint-disable` comment and explanation.
- No component file over 300 lines. Split into sub-components.
- Status transition validation must happen inside the storage/service layer, not just in UI.
- All unique constraints enforced before writes, not just on forms.

---

## 13. Photo & Media (MVP Scope Only)

### What to build in MVP
1. `Site.photoStorageUrl` field — a single string URL per site.
2. On Site Detail: "View Site Photos ↗" button (opens in new tab) if URL is set; placeholder message if not.
3. Inline "Add/Edit Photo Link" form (authorized roles): URL + optional notes. Validate URL format. Write audit event on save.
4. On `/admin/import/photos` and in Site Detail Photos section: a permanently visible static placeholder banner — *"Bulk photo import from SiteTracker export is not yet available."* This is not hidden, not behind a feature flag. It is always visible.

### What NOT to build in MVP
- ZIP photo import, manifest CSV parsing, filename matching logic.
- Per-photo `PhotoAttachment` records.
- Photo gallery or lightbox UI.
- Binary file storage of any kind.
- Camera capture.

### Photo Type Taxonomy (define as an enum/constant — do not implement UI for it yet)
```ts
export const PHOTO_TYPES = [
  'Height', 'Balance-Orientation', 'Install-Mount',
  'Sector-North', 'Sector-South', 'Sector-East', 'Sector-West',
  'CableManagement', 'Label-SerialTag', 'SiteOverview',
  'Before-PreInstall', 'After-Completion', 'Damage', 'Other'
] as const
```

---

## 14. MVP Acceptance Checklist

The build is not complete until every item below is verifiably true:

**Auth**
- [ ] Sign-in, sign-out, sign-up with PBKDF2 hashing work
- [ ] Protected routes redirect to `/signin`; Management routes deny other roles
- [ ] Disabled users cannot sign in

**Assets**
- [ ] Asset list with search, filter, sort, and CSV export works
- [ ] Asset detail shows all sections including full movement history
- [ ] Status transitions are enforced against the allowed matrix
- [ ] Management override with reason (min 10 chars) unblocks restricted transitions

**Sites**
- [ ] New site provisioning creates `Pending` site and auto-generates Install project
- [ ] Asset assignment from available pool triggers correct status/location transitions
- [ ] Assigning to an occupied site is blocked with a clear warning
- [ ] Site detail Photos section: URL link, inline edit form, photo import placeholder all present

**CSV Import**
- [ ] Import validates headers; rejects blank serial/MAC rows
- [ ] Re-import of same file creates zero new records (idempotent)
- [ ] On-Air rows default `ownerTeam` to `5G Ops Team`
- [ ] Preview step shows match/reject counts before commit

**Intake Workflows**
- [ ] All 6 intake forms (field pull, warehouse, lab, OEM ship, OEM return, decommission) functional and role-gated
- [ ] Field pull (no replacement) → site `Inactive + needsRevisit`
- [ ] Field pull (with replacement) → replacement asset created, site updated, RMA project auto-generated
- [ ] OEM repaired → MAC update with audit event
- [ ] OEM replaced → old serial locked, replacement serial linked
- [ ] Decommission both paths work correctly

**Projects & Templates**
- [ ] Templates CRUD works in `/admin/templates`
- [ ] Projects auto-generated on site provision, field pull with replacement, decommission
- [ ] Project checklist is role-gated; project close requires all required items

**Forecasting & Campaigns**
- [ ] Forecasting CRUD with Forecast vs. Actuals comparison works
- [ ] Campaigns track completion percentage live
- [ ] Dashboard shows approaching forecast alerts

**Dashboard**
- [ ] D3 geographic map renders with color-coded site markers and click drilldown
- [ ] D3 status donut chart filters asset list on click
- [ ] Recent activity feed shows last 20 movements

**Notifications & Audit**
- [ ] All defined notification triggers fire correctly
- [ ] Header bell shows unread count; mark all read works
- [ ] Audit log records all event types; filterable; CSV exportable

**UX**
- [ ] Skeleton loaders on all loading states
- [ ] Empty and error states on all major views
- [ ] Mobile-responsive intake forms
- [ ] All icon-only buttons have `aria-label`
- [ ] All buttons have real `onClick` handlers

---

## 15. Build Phases (work in this order — complete each before starting the next)

### Phase 1 — Shell, Routing, Auth, Guards
App layout (sidebar nav, header with bell + user menu, gradient background), react-router-dom setup, all route placeholders, sign-in/sign-up pages, PBKDF2 auth implementation, session management, role guard HOC/hook, Not Authorized page, 404 page.

### Phase 2 — Data Models, Storage Layer, Sites & Assets
All TypeScript types in `types.ts`. `storage.ts` with typed CRUD for every entity + simulated latency. Site list, site detail (all sections except intake/project data). Asset list, asset detail. Manual asset create. React Query setup with consistent keys.

### Phase 3 — Movement History, State Machine, Intake Forms
`ALLOWED_TRANSITIONS` map. State machine validation in storage layer. All 6 intake forms wired to data layer. Movement history timeline component. Site association history component. Status/location badge component system.

### Phase 4 — CSV Import, Validation, Audit Log
Full CSV import at `/assets/import`: header validation, row normalization, duplicate detection, preview step, commit, `CsvImportBatch` record, audit event, notification. `writeAudit()` utility. Audit log viewer at `/admin/audit` with filter and CSV export.

### Phase 5 — Dashboard, D3 Charts, Notifications
KPI cards. D3 geographic map (bundled GeoJSON + zip-to-lat/lng JSON). D3 status donut chart. Recent activity feed. Campaign progress cards. Approaching forecast alerts. Notification bell, dropdown, `/notifications` page, all notification trigger calls wired in.

### Phase 6 — Forecasting & Campaigns
Forecast list, detail, create/edit. Forecast vs. Actuals calculation. Campaign list, detail, create/edit. Campaign completion percentage. Link forecast to campaign.

### Phase 7 — Project Templates & Projects
Template CRUD at `/admin/templates`. Project list and detail with role-gated checklist. Auto-generation wiring (site provision → Install, field pull with replacement → RMA, decommission → Decommission). Project close validation.

### Phase 8 — Site Provisioning, Asset Assignment, Decommission
`/sites/new` two-step form with Quick Scan. `/sites/:siteId/assign` with confirmation screen and occupied-site guard. `/intake/decommission` with both disposition paths. Map view at `/map`.

### Phase 9 — Photo Links & Placeholders
`photoStorageUrl` field on Site. "View Site Photos" button and inline edit form on Site detail. Placeholder banners on Site detail and `/admin/import/photos`. PHOTO_TYPES constant defined.

### Phase 10 — Reporting, Export, Admin QA Pass
CSV export buttons on asset list, site list, audit log, project list. User admin at `/admin/users`. Asset admin at `/admin/assets` with override modal. Quick Scan (BarcodeDetector) integration on asset assignment and intake serial fields. Full QA pass against acceptance checklist.

---

## 16. Explicitly Out of Scope for MVP (do not build)

- ZIP photo import / filename parsing / photo batch matching
- Per-photo `PhotoAttachment` records or gallery UI
- Binary photo/file storage (no IndexedDB for files)
- Camera capture for photos
- SiteTracker direct API integration
- Email or push notifications (in-app only)
- Forecasting for Swap / Replace / Decom cycles
- Ticket Module (IOP) / Handback process
- Upsert on CSV re-import
- Multi-factor authentication
- Bulk asset status changes
- Dark mode

---

## 17. Output Expectations

- Production-quality TypeScript React code integrated into the Vite project structure.
- Consistent file naming: `PascalCase` for components, `camelCase` for utilities and hooks.
- Component files max 300 lines. Extract sub-components when needed.
- No inline styles — Tailwind utility classes only.
- No commented-out code in delivered files.
- Each phase ends with all prior phases still working — no regressions.
- Reference `RADIOLOOP_FUNCTIONAL_SPEC.md` for full field definitions, the complete permission matrix, and the full audit event catalog when in doubt.
