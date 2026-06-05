# RadioLoop v1.3 — Requirements Summary

**Product:** RadioLoop  
**Version:** 1.3  
**Date:** 2026-06-05  
**Purpose:** Quick-reference requirements document for stakeholders, developers, and project planning.

---

## What Is RadioLoop?

RadioLoop is an internal operations web app for tracking **5G radio assets** across their full lifecycle — from warehouse receipt through active field deployment to decommission or retirement. It replaces manual tracking in desktop tools and gives every team (Field Ops, Warehouse, Lab, Asset Management, and Management) a single, role-aware interface to manage equipment, sites, projects, and photo documentation.

---

## Core Capabilities

| Capability | Summary |
|---|---|
| **Asset Lifecycle Tracking** | Track every radio by serial number and MAC address through 13 lifecycle statuses with enforced state transitions |
| **Site Management** | Provision new sites, assign assets from available pool, manage site-to-asset relationships |
| **Chain of Custody** | Full movement history per asset; every handoff is recorded with team, user, timestamp, and reason |
| **Intake Workflows** | Role-gated forms for field pull, warehouse, lab, OEM ship/return, and decommission |
| **New Site Deployment** | Two-step flow: provision site → assign available asset; field-assignable or app-assignable |
| **Decommissioning** | Two paths: return asset to spares inventory, or mark for physical removal |
| **Project Templates** | Reusable work-order templates for Install, RMA/Swap, Decom, ROW Pole, and Macro Pole projects |
| **Forecasting** | Build-cycle demand forecasting by region and market |
| **Deployment Campaigns** | Group sites into named rollouts and track completion progress |
| **Photo Links** | Link external photo storage (folder URL) to Site ID; one-click access from site detail |
| **Photo Import (Placeholder)** | UI placeholder for future SiteTracker photo batch import — not implemented in MVP |
| **CSV Import** | Import site inventory from SiteTracker export; idempotent with full validation |
| **Audit Log** | Every key action is logged with actor, before/after state, and timestamp |
| **Notifications** | In-app bell with role-targeted alerts for key events |
| **Reporting & Export** | CSV export for assets, movement history, audit log, projects, sites |
| **Admin** | User management, role assignment, audit viewer, template management |

---

## User Roles

| Role | Primary Responsibilities in RadioLoop |
|---|---|
| **Field Ops** | Submit field pull and decommission intakes; assign assets on-site; add photo links |
| **Warehouse** | Submit warehouse intake; manage receiving and dispatch |
| **Lab / Transport Eng** | Submit lab, OEM ship, and OEM return intakes |
| **Asset Mgmt** | Full asset and site management; forecasting; CSV import; reporting; audit view |
| **Management** | All of the above plus admin, overrides, template management, user management |

---

## Asset Lifecycle Statuses

```
Available → Deployed → Pulled from Field → In Warehouse → Available
                                        ↘ In Spares
                                        ↘ Damaged → In Repair → In Warehouse
                                        ↘ In Transit → In Warehouse / Lab / Deployed
          → In Lab → Available / Sent to Vendor / Damaged
          → Sent to Vendor → Returned from OEM → In Warehouse / In Lab
          → Locked (Management override to transition)
          → Retired (terminal)
```

Full allowed transition matrix is in the functional spec (Section 6.3).

---

## Site Operational Statuses

`Pending` → `On-Air` → `Inactive` → `Decommissioned`
Also: `Cancel`, `Test Site`

`siteStatus` is distinct from asset `currentStatus` and asset `currentLocation`.

---

## Key Business Rules (Summary)

1. `assetId` must always equal `radioSerialNumber`
2. Serial, MAC address, and Asset ID must all be unique across the system
3. On-Air assets imported via CSV default to owner team `5G Ops Team`
4. Field pull with no replacement → site flagged `Needs Revisit`
5. Field pull with replacement → replacement asset created, RMA project auto-generated
6. OEM replacement → old serial locked, new serial linked
7. OEM repair → MAC may be updated with audit trail
8. Decommission (Return to Spares) → site cleared, asset moved to spares
9. Decommission (Mark for Removal) → site flagged `Needs Revisit`, logistics notified
10. Management overrides require a written reason (min 10 characters)
11. CSV re-import is idempotent — no duplicate assets created
12. Status transitions outside the allowed matrix are blocked without Management override

---

## Intake Workflows — Summary

| Workflow | Route | Who Submits |
|---|---|---|
| Field Pull | `/intake/field-pull` | Field Ops, Asset Mgmt, Management |
| Warehouse Intake | `/intake/warehouse` | Warehouse, Asset Mgmt, Management |
| Lab Intake | `/intake/lab` | Lab/Transport Eng, Asset Mgmt, Management |
| OEM Ship | `/intake/oem-ship` | Lab/Transport Eng, Asset Mgmt, Management |
| OEM Return | `/intake/oem-return` | Lab/Transport Eng, Asset Mgmt, Management |
| Decommission | `/intake/decommission` | Field Ops, Asset Mgmt, Management |
| New Site + Asset Assignment | `/sites/new`, `/sites/:id/assign` | Field Ops, Asset Mgmt, Management |

---

## Project Types (Templates)

| Project Type | Auto-Generated When | Can Also Be Created Manually |
|---|---|---|
| `Install` | New site provisioned | Yes |
| `RMA / Replacement` | Field pull with replacement serial | Yes |
| `Decommission` | Decommission intake submitted | Yes |
| `ROW Pole` | Manual only | Yes |
| `Macro Pole` | Manual only | Yes |

---

## Photo & Media Strategy

### MVP
- Photos are linked per **Site ID** via a single URL (`photoStorageUrl`)
- The URL points to an external location (shared drive, cloud folder, SiteTracker page, or any URL)
- "View Site Photos" button on site detail opens URL in a new tab
- Authorized roles can add/edit the URL inline; audit event written on change
- **Photo import is a visible placeholder only** — not implemented in MVP

### Post-MVP (when implemented)
- Bulk ZIP import from SiteTracker export with filename-based site matching
- Per-photo records with taxonomy (Height, Balance/Orientation, Install/Mount, Sector-N/S/E/W, Cable Management, Label/Serial Tag, Site Overview, Before, After/Completion, Damage, Other)
- Multiple photos per site per type (e.g., 3 height shots, 4 sector angles)
- Tabbed photo gallery UI on site detail
- Required photo checklist on project templates

### Pre-Build Confirmations Needed (Photo Import)
- Filename convention: site name, site ID, or serial?
- Is a manifest CSV available from SiteTracker or photo filenames only?
- Does filename encode photo type (height, install, balance)?
- What is the external storage format: HTTPS URL, UNC path, or other?

---

## CSV Import — Quick Reference

**Source:** SiteTracker site inventory export  
**Mode:** Create New + Skip Duplicates (upsert is post-MVP)  
**Idempotent:** Yes — re-import produces no duplicates  

Required CSV headers include: `FieldAsset Serial Number`, `FieldAsset MAC Address`, `Site ID`, `Site Name`, `Site Status`

Rows are rejected if: serial is blank, MAC is blank  
Rows are skipped if: serial or MAC already exists in the system  
On-Air rows: default `ownerTeam = 5G Ops Team`

---

## Routes — Quick Reference

### Public
`/signin` · `/signup`

### All Authenticated Users
`/dashboard` · `/assets` · `/assets/:serial` · `/sites` · `/sites/new` · `/sites/:siteId` · `/sites/:siteId/assign` · `/intake/*` · `/projects` · `/projects/:projectId` · `/forecasting` · `/forecasting/:forecastId` · `/campaigns` · `/campaigns/:campaignId` · `/map` · `/notifications`

### Management Only
`/assets/import` · `/admin` · `/admin/users` · `/admin/assets` · `/admin/audit` · `/admin/templates` · `/admin/import/photos`

---

## Tech Stack

| | |
|---|---|
| Framework | Vite + React + TypeScript |
| Styling | Tailwind CSS + shadcn/ui |
| Routing | react-router-dom |
| Data | @tanstack/react-query |
| Icons | lucide-react |
| Charts | D3 (geographic map + status chart) |
| Auth | Local auth, Web Crypto PBKDF2 |
| Storage | LocalStorage (MVP) |
| New dependencies | None |

---

## MVP Build Phases

| Phase | Focus |
|---|---|
| 1 | App shell, routing, auth, role guards |
| 2 | Data models, LocalStorage layer, Site + Asset list/detail |
| 3 | Movement history, state machine, intake forms |
| 4 | CSV import, validation, idempotency, audit log |
| 5 | Dashboard, D3 geographic map, D3 status chart, notifications |
| 6 | Forecasting + Deployment Campaigns |
| 7 | Project Templates + Projects + auto-generation |
| 8 | Site provisioning, asset assignment, decommission intake |
| 9 | Photo URL link + photo import placeholder UI |
| 10 | Reporting/export, scanning quick-entry, admin QA pass |

---

## Not In Scope (MVP)

| Out of Scope | Reason |
|---|---|
| SiteTracker direct API integration | File-based import only |
| ZIP photo import with matching | Placeholder only; deferred due to storage concerns + open naming questions |
| Binary photo storage | LocalStorage/IndexedDB limits; deferred |
| Email or push notifications | In-app only for MVP |
| Forecasting for Swap/Replace/Decom | Build cycle only per business requirement |
| Ticket Module (IOP) / Handback | Not required for this team |
| Upsert on CSV re-import | Skip-duplicates only in MVP |
| Multi-factor authentication | Post-MVP |
| Bulk asset status changes | Post-MVP |

---

## Reference Documents

- Full Functional Specification: `RADIOLOOP_FUNCTIONAL_SPEC.md`
- Open items and pre-build dependencies: see Section 17 of the functional spec
- Deferred features full list: see Section 18 of the functional spec
