# StockPilot — Project State

**Last Updated:** November 29, 2026  
**Current Milestone:** Phase 2 & 3 Complete (Production Stability, Multi-Warehouse UI, and Batch FEFO Engine)  
**Tracked Repository:** [https://github.com/aaryan-paliwal/stockpilot.git](https://github.com/aaryan-paliwal/stockpilot.git) (`main` branch)

---

## 1. Executive Summary & Current Milestone
StockPilot has undergone a production overhaul, transforming from an executive prototype into an operational multi-facility inventory management platform. Critical database data-loss bugs, transactional rollback flaws, container mismatches, and missing core modules (warehouses, transfers, batches, replenishment reordering) have been fixed and verified.

---

## 2. What Is Completed & Verified

### Backend & Infrastructure
- [x] **Docker Compose Stack**: `docker-compose.yml` configured with `postgres:16-alpine`, `inventory-backend`, and `frontend`.
- [x] **Zero Data-Loss Product Updates**: `ProductRepositoryImpl.java` updated to persist `sku`, `uom`, `cost_price`, `selling_price`, and `supplier_id`.
- [x] **Safe Ledger Soft Deletes**: Avoids hard `DELETE FROM products` on items with historical ledger transactions, preserving immutable audit triggers.
- [x] **Transaction Rollbacks**: `GeneralStatusCodeErrorException` extends `RuntimeException`, ensuring Spring `@Transactional` rolls back on failures.
- [x] **PostgreSQL Type Fixes**: Fixed boolean `is_read` handling and timestamp casting in `NotificationRepositoryImpl.java` and `AuditTrailRepositoryImpl.java`.
- [x] **Actuator & Security**: Enabled `/actuator/health` and `/actuator/info` for orchestrator probes; restricted public registration to `UserRole.USER`.
- [x] **Product Batches & FEFO Engine**: Built `ProductBatchService`, `ProductBatchServiceImpl`, and `ProductBatchController` (`/batches`) for lot expiration tracking and First-Expired-First-Out recommendations.
- [x] **Backend Build Verification**: `./mvnw test-compile` passes with **0 errors** across 152 source files.

### Frontend (React 19 + Tailwind CSS 4)
- [x] **Warehouses Module (`WarehousesPage.jsx`)**: Multi-facility management, facility code generation, active/inactive toggles, and per-facility inventory balance modal.
- [x] **Transfers Module (`TransfersPage.jsx`)**: Manifest creation, inter-warehouse routing, and state machine transitions (`INITIATED` $\to$ `APPROVED` $\to$ `COMPLETED`/`CANCELLED`).
- [x] **Replenishment Reorder Modal (`ReorderModal.jsx`)**: Replaced `alert()` with a full replenishment PO generator modal with supplier and warehouse selection.
- [x] **Products Master Table (`ProductsPage.jsx`)**: Added SKU tags, UOM, Cost/Selling prices, Gross Margin calculations, and pagination controls.
- [x] **Correlation ID Sanitization**: Replaced plaintext email with cryptographically random UUID in `api.js`.
- [x] **Frontend Build Verification**: `npm run build` succeeds in under 2 seconds with clean minified assets in `dist/`.

---

## 3. What Is Currently Broken or Pending
1. **Uncommitted Working Tree**: Clean. Phase 1–3 production upgrades staged and committed in 4 semantic commits.
2. **Organization-Level Multi-Tenancy**: Data is partitioned by `user_id`; multi-user company collaboration requires an `organization_id` layer (Phase 5).
3. **Formal PO / SO Tables**: Replenishment orders currently mutate stock transactions directly; formal Purchase Order documents with approval lifecycles are the focus of Phase 4.

---

## 4. Key Files Changed in Last Milestone

| Component | Path | Description |
| :--- | :--- | :--- |
| **Orchestration** | `docker-compose.yml` | PostgreSQL 16 Alpine + Backend + Frontend multi-container config |
| **Backend Repo** | `inventory-backend/src/.../ProductRepositoryImpl.java` | Fixed SKU/pricing update loss and immutable ledger deletion |
| **Backend Errors** | `inventory-backend/src/.../GeneralStatusCodeErrorException.java` | Switched to `RuntimeException` for `@Transactional` rollback |
| **Backend Batch** | `inventory-backend/src/.../ProductBatchController.java` | Endpoints for lot creation, expiration alerts, and FEFO dispatch |
| **Frontend Page** | `frontend/src/pages/WarehousesPage.jsx` | Multi-facility inventory management screen |
| **Frontend Page** | `frontend/src/pages/TransfersPage.jsx` | Inter-warehouse transfer manifest and approval state machine |
| **Frontend Order** | `frontend/src/components/orders/ReorderModal.jsx` | Real PO generation modal replacing mockup alert |
| **Frontend Catalog**| `frontend/src/pages/ProductsPage.jsx` | Full SKU, UOM, margin calculations, and pagination |
| **Frontend API** | `frontend/src/services/api.js` | Removed email PII leak; added warehouse and transfer APIs |

---

## 5. Exact Next Step
- Push committed Phase 1–3 upgrades to `https://github.com/aaryan-paliwal/stockpilot.git` on `main`.
- Begin Phase 4: Full Supply Chain Order Lifecycle (PO schema, Flyway migrations, PO state machine, and Goods Receiving Notes / GRN).
