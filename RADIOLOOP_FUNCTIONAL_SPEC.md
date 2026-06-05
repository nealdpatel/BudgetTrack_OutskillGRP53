# RadioLoop v1.3 — Full Functional Specification

**Product:** RadioLoop  
**Version:** 1.3  
**Last Updated:** 2026-06-05  
**Status:** Pre-Build Spec — Approved for Development  

---

## Table of Contents

1. [Overview & Purpose](#1-overview--purpose)
2. [Tech Stack](#2-tech-stack)
3. [Product Goals](#3-product-goals)
4. [User Roles & Permission Matrix](#4-user-roles--permission-matrix)
5. [Data Entities](#5-data-entities)
6. [Status Model & State Machine](#6-status-model--state-machine)
7. [Hard Business Rules](#7-hard-business-rules)
8. [Routes & Route Guards](#8-routes--route-guards)
9. [Feature Specifications](#9-feature-specifications)
   - 9.1 Authentication
   - 9.2 Dashboard
   - 9.3 Sites
   - 9.4 Assets
   - 9.5 Intake Workflows
   - 9.6 Projects & Templates
   - 9.7 Forecasting
   - 9.8 Deployment Campaigns
   - 9.9 Photo Links & Media
   - 9.10 Admin
   - 9.11 Notifications
   - 9.12 Reporting & Export
10. [CSV Import Specification](#10-csv-import-specification)
11. [Photo & Media Strategy](#11-photo--media-strategy)
12. [Audit & Compliance](#12-audit--compliance)
13. [UX & Accessibility Requirements](#13-ux--accessibility-requirements)
14. [Non-Functional Requirements](#14-non-functional-requirements)
15. [MVP Acceptance Checklist](#15-mvp-acceptance-checklist)
16. [Build Phases](#16-build-phases)
17. [Open Items & Pre-Build Dependencies](#17-open-items--pre-build-dependencies)
18. [Deferred / Post-MVP Features](#18-deferred--post-mvp-features)

---

## 1. Overview & Purpose

RadioLoop is an enterprise internal operations tool for tracking **5G radio assets** across their full lifecycle, from warehouse intake through active field deployment to decommission or retirement. It supports coordinated team handoffs, chain-of-custody audit trails, site provisioning, deployment campaigns, and project-based field workflows.

RadioLoop replaces manual tracking currently performed in desktop tools (SiteTracker) and consolidates asset identity, location, team ownership, movement history, intake submissions, forecasting, and photo documentation into a single, role-aware web application.

**Target users:** Field Ops, Warehouse teams, Lab/Transport Engineers, Asset Management, and Operations Management.

---

## 2. Tech Stack

| Layer | Technology |
|---|---|
| Framework | Vite + React + TypeScript |
| Styling | Tailwind CSS + shadcn/ui |
| Routing | react-router-dom |
| Data fetching | @tanstack/react-query (simulated latency + proper query invalidation) |
| Icons | lucide-react |
| Charting | D3 (minimum one chart with click drilldown) |
| Auth | Local auth, Web Crypto PBKDF2 password hashing |
| Persistence | LocalStorage (MVP) |
| New dependencies | None permitted |

---

## 3. Product Goals

RadioLoop must support two asset categories:

1. **Deployed field assets** — radios actively installed at a live site
2. **Non-deployed assets** — assets in any non-field state: spare, warehouse, lab, repair, vendor/OEM, damaged, transit, retired

The application must track:

- Asset identity (serial, MAC, vendor)
- Current lifecycle status
- Current physical location
- Team ownership and individual assignment
- Movement history and chain of custody
- Site associations (current and historical)
- Intake workflow submissions by role
- Project-based work orders tied to site activity
- Deployment forecasting for build cycles
- Notification events
- Audit events across all key actions
- CSV import from site inventory exports
- Photo URL links per site (with import placeholder)

---

## 4. User Roles & Permission Matrix

### Role Definitions

| Role | Description |
|---|---|
| **Field Ops** | Technicians performing on-site work — installs, swaps, pulls |
| **Warehouse** | Staff managing receiving, storage, and dispatch of physical units |
| **Lab / Transport Eng** | Engineers handling lab testing, staging, and logistics coordination |
| **Asset Mgmt** | Operations staff responsible for inventory accuracy and process oversight |
| **Management** | Full access including admin, overrides, imports, and template management |

### Permission Matrix

| Permission | Field Ops | Warehouse | Lab/Transport | Asset Mgmt | Management |
|---|---|---|---|---|---|
| View assets | Yes | Yes | Yes | Yes | Yes |
| Create asset (manual) | No | No | No | Yes | Yes |
| Edit asset fields | No | No | No | Yes | Yes |
| Field pull intake | Yes | No | No | Yes | Yes |
| Warehouse intake | No | Yes | No | Yes | Yes |
| Lab intake | No | No | Yes | Yes | Yes |
| OEM ship intake | No | No | Yes | Yes | Yes |
| OEM return intake | No | No | Yes | Yes | Yes |
| Decommission intake | Yes | No | No | Yes | Yes |
| New site provisioning | Yes | No | No | Yes | Yes |
| Assign asset to site | Yes | No | No | Yes | Yes |
| CSV asset import | No | No | No | Yes | Yes |
| Photo URL add/edit | Yes | No | No | Yes | Yes |
| Photo URL view/click | Yes | Yes | Yes | Yes | Yes |
| Create/edit forecast | No | No | No | Yes | Yes |
| View forecast | Yes | Yes | Yes | Yes | Yes |
| Create/edit campaign | No | No | No | Yes | Yes |
| Create project (manual) | No | No | No | Yes | Yes |
| Update project checklist | Yes | Yes | Yes | Yes | Yes |
| Admin / user management | No | No | No | No | Yes |
| Audit log view | No | No | No | Yes | Yes |
| Management override | No | No | No | No | Yes |
| Create/edit project templates | No | No | No | No | Yes |
| Export data (CSV) | No | No | No | Yes | Yes |
| Delete photo URL | No | No | No | Yes | Yes |

---

## 5. Data Entities

### 5.1 User

| Field | Type | Notes |
|---|---|---|
| `userId` | UUID | Primary key |
| `email` | string | Unique |
| `passwordHash` | string | PBKDF2 via Web Crypto |
| `displayName` | string | |
| `role` | enum | See Section 4 |
| `isEnabled` | boolean | Disabled users cannot sign in |
| `createdAt` | timestamp | |
| `lastSignInAt` | timestamp | |

---

### 5.2 Site

| Field | Type | Notes |
|---|---|---|
| `siteId` | string | Unique; from CSV or manual entry |
| `siteName` | string | |
| `siteStatus` | enum | `On-Air` / `Inactive` / `Cancel` / `Test Site` / `Pending` / `Decommissioned` |
| `region` | string | |
| `market` | string | |
| `marketAndCluster` | string | |
| `location` | string | |
| `city` | string | |
| `county` | string | |
| `zipCode` | string | |
| `lat` | number | Derived from zip; optional |
| `lng` | number | Derived from zip; optional |
| `siteDescription` | string | |
| `nodeId` | string | |
| `usm` | string | |
| `activeAssetSerial` | string | FK to `RadioAsset.assetId`; null if no active asset |
| `needsRevisit` | boolean | Set true when field pull has no replacement |
| `photoStorageUrl` | string | URL to external photo folder/location; nullable |
| `photoUrlAddedBy` | string | User ID |
| `photoUrlAddedAt` | timestamp | |
| `photoUrlNotes` | string | Optional note about photo source/contents |
| `createdAt` | timestamp | |
| `updatedAt` | timestamp | |

---

### 5.3 RadioAsset

| Field | Type | Notes |
|---|---|---|
| `assetId` | string | Must equal `radioSerialNumber`; unique |
| `radioSerialNumber` | string | Unique |
| `fieldAssetMacAddress` | string | Unique; normalized on entry |
| `assetVendor` | string | |
| `currentStatus` | enum | See Section 6 lifecycle statuses |
| `currentLocation` | enum | See Section 6 location values |
| `ownerTeam` | string | Defaults to `5G Ops Team` for On-Air CSV imports |
| `assignedTo` | string | Individual user or name |
| `linkedSiteId` | string | Current active site association; null if not deployed |
| `replacedBySerial` | string | FK if this asset was replaced; OEM flow |
| `replacesSerial` | string | FK if this asset is a replacement for another |
| `isLocked` | boolean | Set by OEM replaced flow or Management |
| `notes` | string | |
| `importBatchId` | string | FK to CSV import batch if imported |
| `createdAt` | timestamp | |
| `updatedAt` | timestamp | |

---

### 5.4 MovementStatusHistory

| Field | Type | Notes |
|---|---|---|
| `movementId` | UUID | |
| `assetId` | string | FK |
| `fromStatus` | enum | Previous lifecycle status |
| `toStatus` | enum | New lifecycle status |
| `fromLocation` | enum | Previous location |
| `toLocation` | enum | New location |
| `fromOwnerTeam` | string | |
| `toOwnerTeam` | string | |
| `movedBy` | string | User ID |
| `movedAt` | timestamp | |
| `source` | string | e.g., `FieldPullIntake` / `WarehouseIntake` / `ManualOverride` |
| `relatedIntakeId` | string | FK to intake record if applicable |
| `notes` | string | |
| `isManagementOverride` | boolean | |
| `overrideReason` | string | Required if `isManagementOverride` is true; min 10 chars |

---

### 5.5 SiteAssociationHistory

| Field | Type | Notes |
|---|---|---|
| `associationId` | UUID | |
| `assetId` | string | FK |
| `siteId` | string | FK |
| `associatedAt` | timestamp | When asset was assigned to site |
| `disassociatedAt` | timestamp | When asset was pulled; null if still active |
| `associatedBy` | string | User ID |
| `disassociatedBy` | string | User ID |
| `disassociationReason` | string | `FieldPull` / `Decommission` / `Swap` / `Damage` / `Other` |

---

### 5.6 WarehouseIntake

| Field | Type | Notes |
|---|---|---|
| `intakeId` | UUID | |
| `assetId` | string | FK |
| `fromCustody` | string | Team or location handing off |
| `toCustody` | string | Receiving team or location |
| `custodyNote` | string | |
| `receivedBy` | string | User ID |
| `receivedAt` | timestamp | |
| `condition` | enum | `Good` / `Damaged` / `Unknown` |
| `notes` | string | |

---

### 5.7 LabTesting

| Field | Type | Notes |
|---|---|---|
| `testingId` | UUID | |
| `assetId` | string | FK |
| `sourceLocation` | enum | Where asset came from |
| `nextHop` | string | Intended next location/team |
| `testResult` | enum | `Pass` / `Fail` / `Inconclusive` / `Pending` |
| `testedBy` | string | User ID |
| `testedAt` | timestamp | |
| `notes` | string | |

---

### 5.8 OemRepair

| Field | Type | Notes |
|---|---|---|
| `repairId` | UUID | |
| `assetId` | string | FK |
| `shippedTo` | string | Vendor/OEM name |
| `shippedAt` | timestamp | |
| `shippedBy` | string | User ID |
| `trackingNumber` | string | |
| `returnedAt` | timestamp | |
| `repairOutcome` | enum | `Repaired` / `Replaced` / `BeyondRepair` |
| `macUpdated` | boolean | True if MAC address changed on repaired unit |
| `newMacAddress` | string | Populated if `macUpdated` is true |
| `replacementSerial` | string | Populated if `repairOutcome` is `Replaced` |
| `notes` | string | |

---

### 5.9 OemReturn

| Field | Type | Notes |
|---|---|---|
| `returnId` | UUID | |
| `originalAssetId` | string | FK |
| `outcome` | enum | `Repaired` / `Replaced` |
| `returnedAt` | timestamp | |
| `receivedBy` | string | User ID |
| `newAssetId` | string | FK to replacement `RadioAsset` if `Replaced` |
| `notes` | string | |

---

### 5.10 DecomIntake

| Field | Type | Notes |
|---|---|---|
| `decomId` | UUID | |
| `siteId` | string | FK |
| `assetId` | string | FK |
| `decomReason` | enum | `PlannedTakedown` / `LeaseExpiration` / `Damage` / `Upgrade` / `Other` |
| `assetDisposition` | enum | `ReturnToSpares` / `MarkForRemoval` |
| `destinationLocation` | string | Populated if `ReturnToSpares`; warehouse/spares location |
| `submittedBy` | string | User ID |
| `submittedAt` | timestamp | |
| `notes` | string | |

---

### 5.11 SiteDeploymentEvent

| Field | Type | Notes |
|---|---|---|
| `eventId` | UUID | |
| `siteId` | string | FK |
| `assetId` | string | FK |
| `assignedBy` | string | User ID |
| `assignedAt` | timestamp | |
| `assignmentMethod` | enum | `InApp` / `FieldAssignment` |
| `priorAssetId` | string | FK; only if replacing an existing assignment |
| `notes` | string | |

---

### 5.12 DeploymentForecast

| Field | Type | Notes |
|---|---|---|
| `forecastId` | UUID | |
| `forecastName` | string | |
| `region` | string | |
| `market` | string | |
| `targetSiteCount` | number | |
| `forecastedAssetCount` | number | |
| `estimatedStartDate` | date | |
| `estimatedEndDate` | date | |
| `linkedCampaignId` | string | FK; optional |
| `status` | enum | `Draft` / `Committed` / `InProgress` / `Complete` |
| `createdBy` | string | User ID |
| `createdAt` | timestamp | |
| `updatedAt` | timestamp | |
| `notes` | string | |

---

### 5.13 DeploymentCampaign

| Field | Type | Notes |
|---|---|---|
| `campaignId` | UUID | |
| `campaignName` | string | |
| `region` | string | |
| `market` | string | |
| `targetSiteCount` | number | |
| `linkedForecastId` | string | FK; optional |
| `linkedSiteIds` | string[] | Array of Site IDs in this campaign |
| `status` | enum | `Planning` / `Active` / `Complete` / `Cancelled` |
| `startDate` | date | |
| `targetEndDate` | date | |
| `actualEndDate` | date | Populated on completion |
| `createdBy` | string | User ID |
| `createdAt` | timestamp | |
| `updatedAt` | timestamp | |

---

### 5.14 ProjectTemplate

| Field | Type | Notes |
|---|---|---|
| `templateId` | UUID | |
| `templateName` | string | |
| `projectType` | enum | `Install` / `RMA-Replacement` / `Decommission` / `ROW-Pole` / `Macro-Pole` |
| `checklistItems` | object[] | `{ itemId, label, roleRequired, isPhotoRequired }` |
| `requiredDocTypes` | string[] | Document types required for project completion |
| `requiredPhotoTypes` | string[] | Photo types required for project completion (post-MVP enforced) |
| `defaultOwnerTeam` | string | |
| `version` | number | |
| `isActive` | boolean | Only active templates can be used for new projects |
| `createdBy` | string | User ID |
| `createdAt` | timestamp | |
| `updatedAt` | timestamp | |

---

### 5.15 Project

| Field | Type | Notes |
|---|---|---|
| `projectId` | UUID | |
| `templateId` | string | FK |
| `projectType` | enum | Copied from template at creation |
| `siteId` | string | FK |
| `assignedTeam` | string | |
| `assignedTo` | string | Individual user or name |
| `status` | enum | `Open` / `InProgress` / `PendingReview` / `Closed` |
| `completedChecklist` | object[] | `{ itemId, completedBy, completedAt, notes }` |
| `linkedAssets` | string[] | Asset IDs associated with this project |
| `createdBy` | string | User ID |
| `createdAt` | timestamp | |
| `updatedAt` | timestamp | |
| `closedAt` | timestamp | |
| `notes` | string | |

---

### 5.16 Notification

| Field | Type | Notes |
|---|---|---|
| `notificationId` | UUID | |
| `recipientUserId` | string | FK |
| `recipientRole` | string | Role-level broadcast if no specific user |
| `type` | enum | See Section 9.11 |
| `title` | string | |
| `body` | string | |
| `linkedEntityType` | string | `Asset` / `Site` / `Project` / `Import` |
| `linkedEntityId` | string | |
| `isRead` | boolean | |
| `createdAt` | timestamp | |

---

### 5.17 AuditEvent

| Field | Type | Notes |
|---|---|---|
| `auditId` | UUID | |
| `eventType` | string | See Section 12 |
| `actorUserId` | string | User who triggered the event |
| `actorRole` | string | |
| `targetEntityType` | string | |
| `targetEntityId` | string | |
| `description` | string | Human-readable summary |
| `before` | object | State snapshot before change (where applicable) |
| `after` | object | State snapshot after change |
| `isManagementOverride` | boolean | |
| `overrideReason` | string | |
| `createdAt` | timestamp | |

---

### 5.18 CsvImportBatch

| Field | Type | Notes |
|---|---|---|
| `batchId` | UUID | |
| `importedBy` | string | User ID |
| `importedAt` | timestamp | |
| `fileName` | string | |
| `totalRows` | number | |
| `created` | number | New assets created |
| `skippedDuplicates` | number | |
| `rejectedBlankSerial` | number | |
| `rejectedBlankMac` | number | |
| `rejectedOther` | number | |
| `status` | enum | `Complete` / `Partial` / `Failed` |
| `rowErrors` | object[] | `{ rowNumber, reason, rawData }` |

---

### 5.19 PhotoAttachment (Target Model — Post-MVP)

Defined now to lock the shape; not implemented in MVP.

| Field | Type | Notes |
|---|---|---|
| `attachmentId` | UUID | |
| `linkedEntityType` | enum | `Asset` / `Site` / `Project` |
| `linkedEntityId` | string | FK |
| `attachmentMode` | enum | `uploaded` / `linked` |
| `externalUrl` | string | Populated for `linked` mode |
| `externalSource` | enum | `SiteTracker` / `FieldSubmitted` / `Manual` / `Other` |
| `photoType` | enum | See Section 11 taxonomy |
| `sequenceNumber` | number | Ordering within type for a given entity |
| `angleOrAzimuth` | string | Optional degrees or compass label |
| `capturedAt` | timestamp | When photo was taken |
| `capturedBy` | string | Technician name or user ID |
| `caption` | string | |
| `originalFilename` | string | |
| `importBatchId` | string | FK to `PhotoImportBatch` |
| `uploadedBy` | string | User ID |
| `uploadedAt` | timestamp | |

---

### 5.20 DocumentAttachment

| Field | Type | Notes |
|---|---|---|
| `attachmentId` | UUID | |
| `linkedEntityType` | enum | `Asset` / `Site` / `Project` |
| `linkedEntityId` | string | FK |
| `attachmentMode` | enum | `uploaded` / `linked` |
| `externalUrl` | string | Populated for `linked` mode |
| `documentType` | enum | `Permit` / `ROWAgreement` / `Drawing` / `Contract` / `Report` / `SignOff` / `Other` |
| `fileName` | string | |
| `mimeType` | string | |
| `capturedAt` | timestamp | |
| `uploadedBy` | string | User ID |
| `uploadedAt` | timestamp | |

---

## 6. Status Model & State Machine

### 6.1 Site Operational Status

Distinct from asset status. Set on the `Site` entity.

| Value | Meaning |
|---|---|
| `Pending` | Site created in app; not yet On-Air |
| `On-Air` | Site is active and transmitting |
| `Inactive` | Site is inactive; may have a revisit flag |
| `Cancel` | Site cancelled |
| `Test Site` | Site used for testing |
| `Decommissioned` | Site has been formally decommissioned |

---

### 6.2 Asset Lifecycle Status

| Value | Description |
|---|---|
| `Available` | Ready for deployment; in pool |
| `Deployed` | Actively installed at a live site |
| `Locked` | Frozen by Management or OEM replacement; no transitions without override |
| `Pulled from Field` | Removed from site; awaiting disposition |
| `In Warehouse` | Physically at a warehouse location |
| `In Lab` | At a lab or staging facility |
| `Sent to Vendor` | Shipped to OEM/vendor for repair |
| `Returned from OEM` | Received back from vendor |
| `In Repair` | Undergoing repair (internal or external) |
| `In Spares` | In designated spares pool |
| `Damaged` | Confirmed physical damage |
| `In Transit` | In transit between locations |
| `Retired` | End of life; terminal state |

---

### 6.3 Allowed Status Transitions

| From | Allowed Next Statuses |
|---|---|
| `Available` | `Deployed`, `In Lab`, `In Transit`, `In Repair`, `In Spares` |
| `Deployed` | `Pulled from Field`, `Locked` |
| `Pulled from Field` | `In Warehouse`, `In Transit`, `Damaged`, `In Spares` |
| `In Warehouse` | `In Lab`, `Sent to Vendor`, `In Spares`, `Available`, `In Transit` |
| `In Lab` | `In Warehouse`, `Sent to Vendor`, `Available`, `Damaged` |
| `Sent to Vendor` | `Returned from OEM` |
| `Returned from OEM` | `In Warehouse`, `In Lab` |
| `In Repair` | `In Warehouse`, `Returned from OEM` |
| `In Spares` | `Available`, `In Lab`, `In Transit` |
| `In Transit` | `In Warehouse`, `In Lab`, `Deployed` |
| `Damaged` | `In Repair`, `Retired` |
| `Locked` | Management override required to transition |
| `Retired` | Terminal — no transitions permitted |

---

### 6.4 Current Location Values

| Value |
|---|
| `Field` |
| `Warehouse` |
| `Lab` |
| `Vendor/OEM` |
| `Logistics/Spares` |
| `Transit` |
| `Unknown` |

---

## 7. Hard Business Rules

1. `assetId` must equal `radioSerialNumber` at all times.
2. Required fields for all assets: `assetId`, `radioSerialNumber`, `fieldAssetMacAddress`, `currentStatus`, `currentLocation`, `ownerTeam`.
3. Unique constraints: `assetId`, `radioSerialNumber`, `fieldAssetMacAddress`, `siteId` (for active site assignment).
4. CSV import: rows with blank serial are rejected.
5. CSV import: rows with blank MAC are rejected.
6. Default owner team for imported `On-Air` assets is `5G Ops Team`.
7. Upsert on import is not permitted in MVP.
8. Field pull must disassociate the pulled asset from active site fields (clear `Site.activeAssetSerial`, close `SiteAssociationHistory` record).
9. Historical site associations are retained on `SiteAssociationHistory`; they are never deleted.
10. Field pull with no replacement: site outcome must be set to `Inactive + needsRevisit = true`.
11. Field pull with replacement serial: replacement asset must be created and associated to same site; a Project of type `RMA-Replacement` is auto-generated.
12. OEM repaired flow: MAC address on the same serial may be updated; audit event required.
13. OEM replaced flow: old serial is locked (`isLocked = true`); new serial is created and linked to old via `replacesSerial` / `replacedBySerial`.
14. Decommission — Return to Spares: asset transitions to `In Spares` or `In Warehouse`; `Site.activeAssetSerial` cleared; site status set to `Inactive` or `Cancel`.
15. Decommission — Mark for Removal: asset remains at `Pulled from Field`; site set to `Inactive + needsRevisit = true`; notification generated for logistics.
16. Status transitions outside the allowed matrix require a Management override with reason (min 10 chars).
17. Locked assets require Management override to change any status.
18. Retired assets have no permitted transitions.
19. If a site already has an `activeAssetSerial`, assigning a new asset requires the prior asset to be formally pulled first — silent overwrite is not permitted.
20. Project of type `Install` is auto-generated when a new site is provisioned.
21. Project of type `RMA-Replacement` is auto-generated when a field pull includes a replacement serial.
22. Project of type `Decommission` is auto-generated on decommission intake submission.

---

## 8. Routes & Route Guards

### 8.1 Public Routes

| Route | Component | Notes |
|---|---|---|
| `/signin` | SignIn | Redirect to `/dashboard` if already authenticated |
| `/signup` | SignUp | |

### 8.2 Protected Routes (all roles)

| Route | Component | Notes |
|---|---|---|
| `/dashboard` | Dashboard | KPIs, D3 chart, recent activity |
| `/assets` | AssetList | Search, filter, sort |
| `/assets/:serial` | AssetDetail | Full asset view |
| `/sites` | SiteList | All sites |
| `/sites/new` | NewSite | Provision new site |
| `/sites/:siteId` | SiteDetail | Site summary, assets, photos, projects |
| `/sites/:siteId/assign` | AssignAsset | Assign available asset to site |
| `/intake` | IntakeHub | Role-aware intake entry point |
| `/intake/field-pull` | FieldPullForm | |
| `/intake/warehouse` | WarehouseIntakeForm | |
| `/intake/lab` | LabIntakeForm | |
| `/intake/oem-ship` | OemShipForm | |
| `/intake/oem-return` | OemReturnForm | |
| `/intake/decommission` | DecommissionForm | |
| `/projects` | ProjectList | All projects |
| `/projects/:projectId` | ProjectDetail | Checklist, assets, notes |
| `/forecasting` | ForecastList | Forecast records |
| `/forecasting/:forecastId` | ForecastDetail | |
| `/campaigns` | CampaignList | Deployment campaigns |
| `/campaigns/:campaignId` | CampaignDetail | |
| `/map` | MapView | D3 geographic site map |
| `/notifications` | NotificationsPage | Full notification list |

### 8.3 Management-Only Routes

| Route | Component |
|---|---|
| `/assets/import` | CsvImport |
| `/admin` | AdminHub |
| `/admin/users` | UserAdmin |
| `/admin/assets` | AssetAdmin |
| `/admin/audit` | AuditLog |
| `/admin/templates` | TemplateAdmin |
| `/admin/import/photos` | PhotoImportPage (placeholder) |

### 8.4 Guard Behavior

- Unauthenticated users accessing any protected route are redirected to `/signin`.
- Users accessing a Management-only route without the Management role see a friendly **Not Authorized** page.
- Disabled users attempting to sign in receive a clear error message and are not authenticated.
- A `404` page handles all unmatched routes.

---

## 9. Feature Specifications

### 9.1 Authentication

- Local auth only. No SSO in MVP.
- Passwords hashed using Web Crypto PBKDF2 with salt.
- Sign-in form: email + password. On success, store session in LocalStorage.
- Sign-up form: name, email, role selection (role defaults to `Field Ops`; only Management can grant Management role post-registration via Admin).
- Session persists until explicit sign-out or manual clear.
- Audit events: `UserSignIn`, `UserSignOut`, `UserCreated`.

---

### 9.2 Dashboard

**KPI Cards (top row):**
- Total active deployed assets
- Assets in spares / available pool
- Sites On-Air
- Sites needing revisit (`needsRevisit = true`)
- Open projects
- Active campaigns

**D3 Visualization — Primary Chart:**
- US geographic map (D3 + bundled GeoJSON/TopoJSON — no external map library)
- Sites plotted as markers, color-coded by `siteStatus`
- Marker click opens a side panel with site summary and link to site detail
- Filter controls: region, market, status
- This satisfies the "at least one D3 chart with click drilldown" requirement

**D3 Visualization — Secondary Chart:**
- Asset lifecycle status breakdown (donut or bar chart)
- Click a segment to filter the asset list to that status

**Recent Activity Feed:**
- Last 20 movement history events across all assets
- Shows: serial, from/to status, moved by, timestamp
- Each row links to the relevant asset detail

**Active Campaign Cards:**
- Shows in-progress campaigns with completion percentage (sites On-Air / target count)

---

### 9.3 Sites

**Site List (`/sites`):**
- Table with columns: Site ID, Site Name, Status, Region, Market, Active Asset Serial, Needs Revisit, City, Last Updated
- Search by Site ID, Site Name, City
- Filter by Status, Region, Market
- Sort all columns
- Indicator badge for sites with `needsRevisit = true`
- Quick link to site's active asset

**New Site (`/sites/new`):**
- Two-step form:
  - Step 1: Site details (Site Name, Region, Market, City, Zip, Node ID, USM, Description)
  - Step 2: Asset assignment — optional at creation; user can assign later
- On save: site created with `siteStatus: Pending`; auto-generates Install project from active Install template
- If asset assigned immediately: status transition triggered, `SiteDeploymentEvent` written, audit event written

**Site Detail (`/sites/:siteId`):**

Sections:
1. **Summary** — key site fields, status badge, edit button (Asset Mgmt / Management)
2. **Active Asset** — current deployed asset card; links to asset detail; "Assign Asset" button if no active asset
3. **Projects** — linked project cards with status badges; "View All" links to filtered project list
4. **Movement History** — all asset movements associated with this site
5. **Site Association History** — historical asset-to-site pairings with dates
6. **Photos** — see Section 11
7. **Documents** — uploaded or linked documents
8. **Audit Events** — events associated with this site

**Assign Asset to Site (`/sites/:siteId/assign`):**
- Searchable picker of assets with `currentStatus: Available`
- Pre-filtered to nearest warehouse/spares location (by region if available)
- Quick Scan button activates camera for serial barcode scan (via `BarcodeDetector` API; degrades gracefully)
- Confirm screen shows asset summary + site summary before committing
- On confirm: asset `Available → Deployed`, location `→ Field`, `SiteDeploymentEvent` written, `SiteAssociationHistory` opened, audit event written

---

### 9.4 Assets

**Asset List (`/assets`):**

Columns: Serial, MAC, Site ID, Site Name, Site Status, Lifecycle Status, Location, Owner Team, Assigned To, Vendor, Last Updated

- Full-text search: serial, MAC, site name
- Filter: status, location, owner team, region, vendor
- Sort: all columns
- Row click navigates to asset detail
- Export filtered view to CSV

**Asset Detail (`/assets/:serial`):**

Sections:
1. **Asset Summary** — serial, MAC, vendor, created date
2. **Site / Deployment Context** — current site, site status, node ID, USM
3. **Lifecycle Status & Location** — current status badge, location badge, owner team, assigned to
4. **Ownership / Assignment** — history of team assignments
5. **Movement History** — full chain of custody timeline
6. **Intake Records** — all intake form submissions linked to this asset
7. **OEM Records** — repair and return history
8. **Notes** — free text notes log
9. **Audit Events** — all events on this asset

**Asset Create (manual):**
- Available at `/admin/assets` (Management) or inline from intake forms (Asset Mgmt / Management)
- Required: serial, MAC, vendor, initial status, initial location, owner team

---

### 9.5 Intake Workflows

All intake form submissions:
- Update the asset record
- Write a `MovementStatusHistory` record
- Write an `AuditEvent`
- Trigger applicable notifications

**Field Pull (`/intake/field-pull`):**

Inputs:
- Asset serial (scan or type)
- Site ID (auto-populated from asset's linked site)
- Pull reason
- Replacement path toggle: "Is a replacement unit being installed?"

Path A — No replacement:
- Asset: `Deployed → Pulled from Field`, location `Field → Transit`
- Site: `activeAssetSerial` cleared; `needsRevisit = true`; `siteStatus → Inactive`
- `SiteAssociationHistory` record closed
- Notification generated: "Site [X] marked Needs Revisit"

Path B — With replacement:
- Pulled asset: `Deployed → Pulled from Field`
- Replacement serial entered; new `RadioAsset` created with status `Deployed`, location `Field`
- New `SiteAssociationHistory` record opened for replacement serial on same site
- Auto-generate `Project` of type `RMA-Replacement` linked to this site
- `Site.activeAssetSerial` updated to replacement serial

**Warehouse Intake (`/intake/warehouse`):**

Inputs: asset serial, from custody (structured field), to custody, condition, custody note

Transitions: asset to `In Warehouse`, location to `Warehouse`

**Lab Intake (`/intake/lab`):**

Inputs: asset serial, source location, next hop, test type

Transitions: asset to `In Lab`, location to `Lab`

**OEM Ship (`/intake/oem-ship`):**

Inputs: asset serial, vendor name, tracking number, ship date

Transitions: asset to `Sent to Vendor`, location to `Vendor/OEM`

**OEM Return (`/intake/oem-return`):**

Two outcomes:

Repaired (same serial):
- Optional MAC update — if MAC changes: old MAC cleared, new MAC validated for uniqueness, `OemRepair.macUpdated = true`, audit event `OemRepairedMacUpdated`
- Asset: `Sent to Vendor → Returned from OEM`

Replaced (new serial):
- Old serial: locked (`isLocked = true`), status `Locked`, `replacedBySerial` set
- New serial: new `RadioAsset` created, `replacesSerial` set
- `OemReturn` record links both serials
- Audit events: `OemReplacementLinkage`, `AssetLocked`

**Decommission (`/intake/decommission`):**

Inputs: site ID, asset serial (auto-populated), decom reason, disposition selection

Path A — Return to Spares:
- Asset: `Deployed → In Spares` or `In Warehouse`; location updated
- Site: `activeAssetSerial` cleared; `siteStatus → Inactive` or `Cancel`
- `SiteAssociationHistory` record closed

Path B — Mark for Removal:
- Asset: `Deployed → Pulled from Field`; location `Field`
- Site: `activeAssetSerial` cleared; `needsRevisit = true`; `siteStatus → Inactive`
- Notification to logistics team: "Asset at [Site] pending physical pickup"

Both paths auto-generate a `Project` of type `Decommission`.

---

### 9.6 Projects & Templates

**Project Templates (`/admin/templates`) — Management only:**

- List of all templates with type, version, active/inactive status
- Create/edit template: name, type, checklist items (label, required role, photo required flag), required document types, default owner team
- Deactivating a template does not affect existing open projects
- Version increments on any edit; existing projects retain the version they were created under

**Project List (`/projects`):**

Columns: Project ID, Type, Site, Status, Assigned Team, Assigned To, Created, Updated
Filter by type, status, assigned team
Sort all columns

**Project Detail (`/projects/:projectId`):**

Sections:
1. **Summary** — type badge, status, site link, assigned team/person
2. **Checklist** — items from template; each row shows label, required role, completion status, completed by/at; role-gated completion buttons
3. **Linked Assets** — assets involved in this project
4. **Notes** — free text log
5. **Documents** — attached or linked documents
6. **Audit Events**

Project status progressions: `Open → InProgress → PendingReview → Closed`
Closing a project requires all required checklist items to be completed.

---

### 9.7 Forecasting

**Scope:** Build cycle only for MVP. Swap/Replace/Decom forecasting is post-MVP.

**Forecast List (`/forecasting`):**

Cards or table showing all forecasts with status badges, region, market, target count, date range.
Filter by status, region, market.

**Forecast Detail (`/forecasting/:forecastId`):**

Sections:
1. **Forecast Summary** — region, market, target site count, forecasted asset count, dates, status
2. **Forecast vs. Actuals** — compare forecasted asset demand to actual `Deployed` assets in the same region/market over the forecast date range
3. **Linked Campaign** — if a `DeploymentCampaign` is linked, show campaign progress card
4. **Notes**

**Create/Edit Forecast:**
Fields: name, region, market, target site count, forecasted asset count, start date, end date, link to campaign (optional), notes.

**Dashboard integration:**
- Forecast widget shows upcoming forecasts with start date within 7 days (highlights approaching)
- Notification triggers when a forecast start date is within 7 days (to Asset Mgmt and Management)

---

### 9.8 Deployment Campaigns

Campaigns group a set of sites into a named rollout effort and track overall completion.

**Campaign List (`/campaigns`):**

Cards showing: name, region, market, target site count, sites On-Air count, completion percentage, status badge.

**Campaign Detail (`/campaigns/:campaignId`):**

Sections:
1. **Summary** — name, region, market, dates, status, linked forecast
2. **Progress** — `Sites On-Air / Target Sites` bar; percentage complete
3. **Site Table** — all linked sites with current `siteStatus`; click to site detail
4. **Notes**

**Dashboard integration:**
Active campaign progress cards shown on dashboard with live completion percentage.

---

### 9.9 Photo Links & Media

See full specification in Section 11.

**On Site Detail — Photos Section:**

- If `photoStorageUrl` is set: a prominent **"View Site Photos ↗"** button opens the URL in a new tab
- If not set: placeholder state renders with message: *"No photos linked. Add a photo URL or import photos when available."*
- **Add/Edit Photo Link** inline form (authorized roles): URL field, optional notes field; validates URL format on save
- Audit event written on add or change

**Photo Import Placeholder:**

A permanently visible, clearly labeled disabled section on the Site detail Photos area and on `/admin/import/photos`:

> *"Bulk photo import from SiteTracker export is not yet available."*

The section is visible so users understand the capability is planned. It is not hidden or behind a feature flag.

---

### 9.10 Admin

**User Admin (`/admin/users`):**

- Table of all users: name, email, role, status (enabled/disabled), last sign in
- Enable/disable user toggle
- Edit user role
- Audit events: `UserRoleChanged`, `UserEnabled`, `UserDisabled`

**Asset Admin (`/admin/assets`):**

- Full asset list with Management-level actions (edit, lock, management override)
- Management override modal: reason field (min 10 chars required); writes audit event and movement record on state change

**Audit Log (`/admin/audit`):**

- Paginated table: timestamp, actor, role, event type, entity type, entity ID, description
- Filter by event type, actor, date range, entity type
- Export to CSV

**CSV Import (`/assets/import`):**

See Section 10.

**Template Admin (`/admin/templates`):**

See Section 9.6.

---

### 9.11 Notifications

**Header Bell:**
- Unread count badge
- Dropdown preview of most recent 5 unread notifications
- "Mark All Read" button
- "View All" link to `/notifications`

**Notification Triggers:**

| Trigger | Recipient |
|---|---|
| Site marked `Needs Revisit` | Asset Mgmt, Management |
| Replacement asset created | Asset Mgmt |
| OEM return received | Lab/Transport Eng |
| Forecast start date within 7 days | Asset Mgmt, Management |
| Import completed | Importing user |
| Management override occurred | Asset Mgmt |
| Asset in `Sent to Vendor` > 30 days | Asset Mgmt, Management |
| Decommission: asset pending pickup | Warehouse |
| Project checklist fully completed | Management |
| Project status changed to `PendingReview` | Management |

---

### 9.12 Reporting & Export

Available to Asset Mgmt and Management.

| Report | Location | Format |
|---|---|---|
| Asset inventory (filtered view) | Asset List — "Export" button | CSV |
| Movement history for one asset | Asset Detail | CSV |
| Audit log | Admin Audit page | CSV |
| Project status summary | Project List | CSV |
| Site list (filtered view) | Site List | CSV |

All exports include a generated timestamp in the filename.

---

## 10. CSV Import Specification

### 10.1 Supported Headers

```
Site Name, FieldAsset Serial Number, Site Status, Region, Market,
Market & Cluster, Location, City, County, Zip Code, Site ID,
Site Description, Node ID, USM, Asset Vendor, FieldAsset MAC Address
```

### 10.2 Field Mapping

| CSV Header | Maps To |
|---|---|
| `FieldAsset Serial Number` | `radioSerialNumber` and `assetId` |
| `FieldAsset MAC Address` | `fieldAssetMacAddress` |
| `Site Status` | `Site.siteStatus` |
| `Site ID` | `Site.siteId` |
| `Site Name` | `Site.siteName` |
| `Region` | `Site.region` |
| `Market` | `Site.market` |
| `Market & Cluster` | `Site.marketAndCluster` |
| `Location` | `Site.location` |
| `City` | `Site.city` |
| `County` | `Site.county` |
| `Zip Code` | `Site.zipCode` |
| `Site Description` | `Site.siteDescription` |
| `Node ID` | `Site.nodeId` |
| `USM` | `Site.usm` |
| `Asset Vendor` | `RadioAsset.assetVendor` |

### 10.3 Import Behavior

1. Validate headers — reject file if required headers are missing
2. Normalize serial (trim, uppercase) and MAC (trim, uppercase, normalize separators)
3. Reject rows with blank serial — log reason
4. Reject rows with blank MAC — log reason
5. Detect duplicates (serial / MAC / assetId already exists) — skip with reason logged
6. Create new `RadioAsset` and `Site` records for valid rows
7. Default `ownerTeam` to `5G Ops Team` for rows where `siteStatus` is `On-Air`
8. Continue processing entire file — one bad row does not fail the batch
9. Write `CsvImportBatch` record with full row-level error log
10. Write audit event: `CsvImportCompleted`
11. Write notification to importing user with summary

### 10.4 Idempotency

Re-importing the same file must not create duplicate records. Duplicate detection is based on `assetId` (serial) and `fieldAssetMacAddress`. Existing records are skipped with reason `DuplicateSerial` or `DuplicateMac`.

### 10.5 Import Mode

- **MVP mode:** Create New + Skip Duplicates only
- **Upsert / update existing:** post-MVP

### 10.6 Import Preview (UX)

Before committing, show a preview table:

| Row | Serial | MAC | Status | Action | Reason |
|---|---|---|---|---|---|
| 2 | SN-A1B2 | AA:BB:CC:DD | Valid | Will Create | — |
| 5 | SN-C3D4 | — | Rejected | Skip | Blank MAC |
| 8 | SN-E5F6 | EE:FF:00:11 | Duplicate | Skip | DuplicateSerial |

Counts: `X will be created / Y skipped / Z rejected`
User confirms to execute or cancels.

---

## 11. Photo & Media Strategy

### 11.1 MVP Approach — URL Reference Only

Photos are associated at the **Site ID level** via a single URL field (`Site.photoStorageUrl`). This URL points to an external storage location (shared drive, cloud folder, SiteTracker page, or any accessible URL). RadioLoop stores the reference; photos are not imported or stored locally in MVP.

### 11.2 Photo Type Taxonomy (Target Model)

Defined now; enforced post-MVP when per-photo records are implemented.

| Photo Type | What It Captures |
|---|---|
| `Height` | Full pole/structure shot showing mounting height |
| `Balance-Orientation` | Tilt, azimuth, plumb of installed device |
| `Install-Mount` | Close-up of mounting hardware and radio |
| `Sector-North` | Directional shot facing North |
| `Sector-South` | Directional shot facing South |
| `Sector-East` | Directional shot facing East |
| `Sector-West` | Directional shot facing West |
| `CableManagement` | Cable routing and weatherproofing |
| `Label-SerialTag` | Close-up of serial number label or barcode |
| `SiteOverview` | Wide shot of full installation context |
| `Before-PreInstall` | Pre-installation state of location |
| `After-Completion` | Final post-install state |
| `Damage` | Physical damage at any lifecycle point |
| `Other` | Catch-all |

### 11.3 Photo Import — Placeholder (Not Implemented in MVP)

**Target design when implemented:**
- Accepts ZIP of photos + optional manifest CSV
- Manifest CSV maps filenames to site identifiers (Site ID preferred; site name fallback)
- Filename convention to confirm with SiteTracker team: `{SiteIdentifier}_{PhotoType}_{Sequence}.{ext}`
- Import preview shows matched / unmatched / ambiguous / already-linked counts before commit
- Ambiguous matches require manual resolution
- Path-reference storage: base URL entered at import time; RadioLoop stores `basePath + filename`
- `PhotoImportBatch` entity tracks each import run; audit event written on completion
- Idempotent: re-import of same package does not create duplicate attachment records

**MVP placeholder UI locations:**
- Site detail Photos section: static message "Bulk photo import is not yet available"
- `/admin/import/photos`: disabled import card with "Not Yet Available" state

### 11.4 Post-MVP Per-Photo Features

- Per-photo `PhotoAttachment` records (entity defined in Section 5.19)
- Tabbed gallery UI on site detail by photo type
- Photo lightbox with type-grouped navigation
- Required photo checklist on project templates
- Binary upload storage (IndexedDB)
- Camera capture via `getUserMedia`

---

## 12. Audit & Compliance

### 12.1 Audit Event Catalog

| Event Type | Trigger |
|---|---|
| `UserSignIn` | Successful sign-in |
| `UserSignOut` | Sign-out |
| `UserCreated` | New user registered or created by admin |
| `UserRoleChanged` | Role updated by admin |
| `UserEnabled` | Account enabled by admin |
| `UserDisabled` | Account disabled by admin |
| `AssetCreated` | New asset created (manual or import) |
| `AssetUpdated` | Asset fields edited |
| `AssetStatusChanged` | Lifecycle status changed |
| `AssetLocationChanged` | Location changed |
| `AssetLocked` | Asset locked by OEM replacement or Management |
| `AssetRetired` | Asset status set to Retired |
| `SiteCreated` | New site provisioned |
| `SiteStatusChanged` | Site operational status changed |
| `SiteNeedsRevisit` | Site flagged for revisit |
| `SitePhotoUrlUpdated` | Photo URL added or changed on site |
| `AssetAssignedToSite` | Asset assigned to a site |
| `AssetPulledFromSite` | Asset disassociated from site |
| `FieldPullSubmitted` | Field pull intake form submitted |
| `WarehouseIntakeSubmitted` | Warehouse intake submitted |
| `LabIntakeSubmitted` | Lab intake submitted |
| `OemShipSubmitted` | OEM ship intake submitted |
| `OemReturnSubmitted` | OEM return intake submitted |
| `OemRepairedMacUpdated` | MAC address updated on repaired unit |
| `OemReplacementLinkage` | New serial linked as OEM replacement |
| `DecommissionSubmitted` | Decommission intake submitted |
| `ReplacementAssetCreated` | Replacement asset auto-created on field pull |
| `ManagementOverride` | Override action applied with reason |
| `CsvImportCompleted` | CSV import batch finished |
| `ProjectCreated` | Project created (manual or auto-generated) |
| `ProjectStatusChanged` | Project status updated |
| `ProjectChecklistItemCompleted` | Checklist item marked complete |
| `ProjectClosed` | Project closed |
| `ForecastCreated` | Forecast record created |
| `ForecastStatusChanged` | Forecast status updated |
| `CampaignCreated` | Campaign created |
| `CampaignStatusChanged` | Campaign status updated |

### 12.2 Management Override Rules

- Reason field is required; minimum 10 characters.
- Override writes an `AuditEvent` of type `ManagementOverride`.
- If the override changes asset state, a `MovementStatusHistory` record is also written with `isManagementOverride: true`.
- Overrides on Locked or Retired assets require explicit acknowledgment in the override reason.

---

## 13. UX & Accessibility Requirements

- Single light theme only. No dark mode in MVP.
- Vibrant but enterprise-clean visual design.
- Gradient ambient shell background on the app layout.
- Strong visual hierarchy: clear section headers, consistent card spacing, status badge color system.
- Skeleton loaders (`animate-pulse`) on all data-loading states.
- Empty states: every list and table has a designed empty state, not a blank view.
- Error states: every major view handles fetch/storage errors gracefully with a message and retry.
- Loading states: every form submit shows a loading indicator; buttons are disabled during submission.
- Visible focus rings on all interactive elements (keyboard navigation).
- `aria-label` on all icon-only buttons.
- All navigation is keyboard-accessible.
- All buttons have real `onClick` handlers; no dead buttons.
- Mobile-responsive layout: intake forms and Quick Scan flow optimized for portrait phone screens.
- Modals for confirmations (destructive actions, overrides, decommission confirmation).
- Toast notifications for form submission success/failure.

---

## 14. Non-Functional Requirements

- LocalStorage for all entity data in MVP (except binary files, which are deferred).
- React Query keys must be consistent and invalidated on all writes.
- Simulated network latency on React Query fetches (150–400ms) to validate loading states.
- No new npm dependencies permitted beyond the approved tech stack.
- All TypeScript — no `any` types without explicit suppression comment.
- Component files should not exceed 300 lines; split into sub-components if needed.
- Re-importing the same CSV must produce identical results (idempotency).
- All status transitions must be validated against the allowed matrix in Section 6.3 before committing.

---

## 15. MVP Acceptance Checklist

MVP is complete only when all of the following are true:

**Auth & Authorization**
- [ ] 1. Auth with PBKDF2 hashing works; sign-in, sign-out, sign-up all functional
- [ ] 2. Protected routes redirect unauthenticated users to `/signin`
- [ ] 3. Management-only routes deny access to other roles with a friendly Not Authorized page
- [ ] 4. Disabled users cannot sign in

**Assets**
- [ ] 5. Asset CRUD, list, detail, search, filter, sort all functional
- [ ] 6. Lifecycle status and location updates write movement history and audit events
- [ ] 7. Duplicate prevention enforced for serial, MAC, assetId, siteId
- [ ] 8. Status transitions outside the allowed matrix are blocked without Management override

**CSV Import**
- [ ] 9. CSV import validates headers and rejects blank serial/MAC rows
- [ ] 10. Import is idempotent — re-import of same file does not create duplicates
- [ ] 11. On-Air imports default owner team to `5G Ops Team`
- [ ] 12. Import preview shows matched/rejected counts before commit
- [ ] 13. `CsvImportBatch` record and audit event written on completion

**Sites**
- [ ] 14. New site provisioning creates a `Pending` site and auto-generates an Install project
- [ ] 15. Asset assignment from available pool updates asset status to `Deployed`, writes movement history and audit event
- [ ] 16. Assigning an asset to a site with an existing active asset is blocked until prior asset is pulled

**Intake Workflows**
- [ ] 17. Field pull (no replacement) sets site to `Inactive + needsRevisit = true`
- [ ] 18. Field pull (with replacement) creates replacement asset, updates site's active serial, auto-generates RMA project
- [ ] 19. Warehouse, lab, OEM ship, OEM return intake forms are role-aware and functional
- [ ] 20. OEM repaired flow updates MAC with audit event
- [ ] 21. OEM replaced flow locks old serial and links replacement serial
- [ ] 22. Decommission intake supports both disposition paths; site association cleared correctly

**Projects & Templates**
- [ ] 23. Project templates can be created and edited by Management
- [ ] 24. Projects auto-generated on site provision, field pull with replacement, and decommission
- [ ] 25. Project checklist items are role-gated and completable

**Forecasting & Campaigns**
- [ ] 26. Forecast records can be created, edited, and tracked against actuals
- [ ] 27. Campaign records track site progress with live completion percentage
- [ ] 28. Dashboard shows active campaign cards and approaching forecast alerts

**Photos**
- [ ] 29. Site detail Photos section shows "View Site Photos" button when URL is set; opens URL in new tab
- [ ] 30. Photo URL can be added/edited inline by authorized roles; audit event written
- [ ] 31. Photo import placeholder is visible and clearly labeled as not yet available on both Site detail and `/admin/import/photos`

**Dashboard**
- [ ] 32. Dashboard includes D3 geographic site map with color-coded markers and click drilldown
- [ ] 33. Dashboard includes asset status breakdown chart with click-to-filter behavior
- [ ] 34. Recent activity feed shows last 20 movements with asset links

**Notifications & Audit**
- [ ] 35. Notifications generated for all defined triggers in Section 9.11
- [ ] 36. Header bell shows unread count; mark all read works
- [ ] 37. Audit log records all event types from Section 12.1; audit log viewer is filterable and exportable

**UX & Accessibility**
- [ ] 38. Skeleton loaders present on all loading states
- [ ] 39. Empty and error states handled on all major views
- [ ] 40. All icon-only buttons have `aria-label`; keyboard navigation works throughout
- [ ] 41. Mobile-responsive intake forms and quick-scan flow

**Management Override**
- [ ] 42. Override reason (min 10 chars) required; audit event and movement record written

---

## 16. Build Phases

| Phase | Scope |
|---|---|
| **1** | App shell, routing, auth (PBKDF2), role guards, permission matrix, navigation |
| **2** | Data models + LocalStorage layer + Site entity + Asset list/detail |
| **3** | Movement history + state machine enforcement + all intake forms |
| **4** | CSV import + validation + idempotency + audit log |
| **5** | Dashboard + D3 geographic map + D3 status chart + notifications |
| **6** | Forecasting module + Deployment Campaigns |
| **7** | Project Templates + Project work orders + auto-generation triggers |
| **8** | Site provisioning flow + asset assignment + decommission intake |
| **9** | Photo URL link on site detail + photo import placeholder UI |
| **10** | Reporting/export + scanning quick-entry + admin QA pass |

---

## 17. Open Items & Pre-Build Dependencies

The following must be confirmed or resolved before the relevant build phase begins:

| # | Item | Needed Before | Owner |
|---|---|---|---|
| 1 | **SiteTracker photo filename convention** — confirm whether filenames encode site name, site ID, or serial; confirm whether a manifest CSV is available | Phase 9 | SiteTracker team + Product |
| 2 | **Photo volume per site** — confirm max expected photos per site in SiteTracker export; affects storage path planning and import batch sizing | Phase 9 | SiteTracker team |
| 3 | **Photo type encoding in filenames** — confirm if filenames include photo type segments (height, install, balance) or if all photos share a common prefix only | Phase 9 | SiteTracker team |
| 4 | **Base storage path format** — confirm whether photo storage will be a cloud URL (HTTPS), UNC network path, or other; affects how RadioLoop constructs and opens photo links | Phase 9 | Infra / IT |
| 5 | **P2 reference field** — confirm whether P2 project phase data should be stored as a passthrough field on the Site entity for correlation with external systems | Phase 2 | Product |
| 6 | **Zip-to-coordinates mapping** — confirm whether a bundled US zip-to-lat/lng lookup is acceptable or if coordinates should be manually entered per site | Phase 5 | Product |
| 7 | **Decom project auto-generation** — confirm whether auto-generating a Decommission project on every decommission intake is desired, or only on specific decom reasons | Phase 8 | Product |

---

## 18. Deferred / Post-MVP Features

The following are explicitly out of scope for MVP and documented for future sprints:

| Feature | Notes |
|---|---|
| Upsert / update existing assets on CSV re-import | MVP skips duplicates only |
| SiteTracker direct API integration | File-based import only; no live API connection |
| ZIP photo import with filename parsing | Placeholder UI in MVP; full implementation post-MVP |
| Per-photo `PhotoAttachment` records | Entity defined; not implemented |
| Photo gallery / lightbox UI | Requires per-photo records |
| Required photo checklist enforcement on projects | Requires per-photo records |
| Binary photo storage (IndexedDB) | Storage concerns; deferred |
| Camera capture (`getUserMedia`) for photos | Deferred with binary storage |
| Forecasting for Swap / Replace / Decom cycles | Build cycle only in MVP |
| Email or push notifications | Simulated in-app only for MVP |
| Ticket Module (IOP) / Handback process | Not required for this team |
| Scanning (BarcodeDetector) — Quick Scan | Desired; deprioritized if time-constrained |
| Multi-factor authentication | Post-MVP security enhancement |
| Bulk asset operations (multi-select + bulk status change) | Post-MVP |
| Template versioning with migration for open projects | Basic versioning in MVP; migration logic post-MVP |
