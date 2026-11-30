# StockPilot — Project Development Roadmap

Comprehensive engineering milestones for StockPilot, tracking progress from initial executive dashboard prototype to a multi-facility enterprise inventory and warehouse management system.

---

## Phase 1: Core Reliability, Bug Fixes & Infrastructure Alignment
- [x] **PostgreSQL 16 Multi-Container Stack**: Fixed `docker-compose.yml` to spin up `postgres:16-alpine` instead of mismatched MySQL 8.4, with healthchecks and persistent volumes.
- [x] **Product Update SQL Integrity**: Fixed `ProductRepositoryImpl.update()` and `SELECT_DTO` to persist and load all V11 fields (`sku`, `cost_price`, `selling_price`, `uom`, `description`, `supplier_id`).
- [x] **Transactional Rollback on Business Errors**: Made `GeneralStatusCodeErrorException` inherit from `RuntimeException` so Spring `@Transactional` automatically rolls back on errors.
- [x] **Safe Ledger Soft Deletes**: Prevented deletion collisions with PostgreSQL `trg_stock_transactions_immutable` by archiving products with existing stock records.
- [x] **PostgreSQL Query Type Compatibility**: Fixed boolean (`is_read = false/true`) and timestamp casting (`CAST(:date AS TIMESTAMPTZ)`) in `NotificationRepositoryImpl` and `AuditTrailRepositoryImpl`.
- [x] **Security & PII Sanitization**: Replaced email in `X-Correlation-Id` with UUID in `api.js`; locked self-registration role to `UserRole.USER` in `AuthServiceImpl`.
- [x] **Observability & Probes**: Integrated `spring-boot-starter-actuator` with exposed `/actuator/health` and `/actuator/info` endpoints.
- [x] **Container Hardening**: Configured non-root execution (`USER appuser`) in backend `Dockerfile` and added security headers in `frontend/nginx.conf`.

---

## Phase 2: Frontend Completeness & Multi-Location Workflows
- [x] **Multi-Warehouse Facilities UI (`WarehousesPage.jsx`)**: Added facility registration, facility codes, address management, active/inactive controls, and on-demand inventory viewing.
- [x] **Inter-Warehouse Transfers UI (`TransfersPage.jsx`)**: Created full UI for the transfer state machine (`INITIATED` $\to$ `APPROVED` $\to$ `COMPLETED` / `CANCELLED`) with pessimistic row locking.
- [x] **Automated Purchase Reordering (`ReorderModal.jsx`)**: Replaced `window.alert()` with an interactive replenishment purchase order dialog linking suppliers and target facilities.
- [x] **Enterprise Products Master (`ProductsPage.jsx`)**: Added SKU tags, UOM, Cost/Selling prices, gross profit margin calculations, and client/server pagination.
- [x] **Navigation & Route Integration**: Wired `/warehouses` and `/transfers` into `Sidebar.jsx`, `MainLayout.jsx`, and `AppRoutes.jsx`.

---

## Phase 3: Product Lot/Batch Tracking & FEFO Engine
- [x] **Product Batch Domain Architecture**: Built `ProductBatchService`, `ProductBatchServiceImpl`, and `ProductBatchController` (`/batches`).
- [x] **Expiry & Lot Attribution**: Connected V15 Flyway schema for `product_batches` and `batch_inventory`.
- [x] **FEFO Recommendation API**: Implemented First-Expired-First-Out dispatch recommendation endpoints (`/batches/warehouse/{whId}/product/{prodId}/fefo`).
- [ ] **Batch UI Management**: Dedicated frontend screens for inspecting expiring lots and lot allocation during stock movements.

---

## Phase 4: Full Supply Chain Order Lifecycle (PO & SO)
- [x] **Purchase Orders (PO) Table & Endpoints**: Dedicated `purchase_orders` and `purchase_order_items` schema with Draft $\to$ Issued $\to$ Received workflow (`V16__purchase_orders_and_goods_receipts.sql`, `PurchaseOrderService`, `PurchaseOrderController`).
- [x] **Goods Receipt Notes (GRN) & 3-Way Matching**: Warehouse receiving dock verification against PO line items, atomic warehouse inventory increments, and immutable ledger stock recording.
- [x] **Purchase Orders & Dock Intake UI (`PurchaseOrdersPage.jsx`)**: Full frontend management screen with PO drafting (`CreatePurchaseOrderModal.jsx`), receiving dock modal (`ReceiveGoodsModal.jsx`), and receipt inspection (`ViewReceiptsModal.jsx`).
- [x] **Sales Orders (SO) & Available-to-Promise (ATP)**: Customer order reservations preventing stock over-allocation (`V17__sales_orders_and_atp_reservation.sql`, `SalesOrderService`, `SalesOrderController`, `SalesOrdersPage.jsx`, `CreateSalesOrderModal.jsx`, `FulfillSalesOrderModal.jsx`, `ViewSalesShipmentsModal.jsx`).
- [ ] **Barcode & QR Scanner**: Camera-based scanner (`html5-qrcode`) and GS1-128 label generator (`JsBarcode`) for rapid SKU intake.

---

## Phase 5: Organization Multi-Tenancy & Team Collaboration
- [ ] **Organization / Tenant Domain Migration**: Transition from per-`user_id` partitioning to `organization_id` foreign keys.
- [ ] **Role-Based Access Control (RBAC)**: Support team roles (`ROLE_OWNER`, `ROLE_ADMIN`, `ROLE_MANAGER`, `ROLE_CLERK`).
- [ ] **Team Invitations & Member Management**: Email invitations to invite colleagues to the same inventory organization.

---

## Phase 6: Cloud Native Deployment & Enterprise Production
- [x] **Docker Compose Production Manifest**: Full 3-tier local and server orchestration.
- [ ] **CI/CD Automation Pipeline**: GitHub Actions workflow for automated backend testing, linting, and multi-architecture Docker image builds.
- [ ] **Kubernetes / Helm Manifests**: Production deployments with Horizontal Pod Autoscaling and secret management.
- [ ] **Redis Rate Limiting & Audit Tamper-Resistance**: Rate limiting on `/auth/*` and cryptographic audit log verification.
