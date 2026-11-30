# StockPilot — Project State

**Last Updated:** November 30, 2026  
**Current Milestone:** Phase 4 In Progress (Backend PO & Goods Receiving Complete; Frontend PO Screens Queued)  
**Tracked Repository:** [https://github.com/aaryan-paliwal/stockpilot.git](https://github.com/aaryan-paliwal/stockpilot.git) (`main` branch)

---

## 1. Executive Summary & Current Milestone
StockPilot has reached Phase 4 completion for the backend supply chain order lifecycle. Formal Purchase Order (PO) documents, line items, and warehouse dock Goods Receipt Notes (GRN) have been designed, migrated, and verified with unit test suites. The receiving dock engine enforces 3-way matching against remaining ordered quantities, updates destination warehouse balances, increments master product quantities, records immutable `stock_transactions`, and attributes lot/batch records when specified.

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
- [x] **Purchase Orders & Goods Receiving Schema (`V16`)**: Authored `V16__purchase_orders_and_goods_receipts.sql` with `purchase_orders`, `purchase_order_items`, `goods_receipts`, and `goods_receipt_items`.
- [x] **Purchase Order Domain & REST Engine**: Built `PurchaseOrderRepositoryImpl`, `GoodsReceiptRepositoryImpl`, `PurchaseOrderServiceImpl`, and `PurchaseOrderController` (`/orders/purchase`) supporting draft creation, issuing, cancellation, and receiving dock GRNs.
- [x] **Backend Test Verification**: `PurchaseOrderControllerTest` passes with **7/7 tests green**; `./mvnw test-compile` compiles **170 source files with 0 errors**.

### Frontend (React 19 + Tailwind CSS 4)
- [x] **Warehouses Module (`WarehousesPage.jsx`)**: Multi-facility management, facility code generation, active/inactive toggles, and per-facility inventory balance modal.
- [x] **Transfers Module (`TransfersPage.jsx`)**: Manifest creation, inter-warehouse routing, and state machine transitions (`INITIATED` $\to$ `APPROVED` $\to$ `COMPLETED`/`CANCELLED`).
- [x] **Replenishment Reorder Modal (`ReorderModal.jsx`)**: Replaced `alert()` with a full replenishment PO generator modal with supplier and warehouse selection.
- [x] **Purchase Orders Management (`PurchaseOrdersPage.jsx`)**: Comprehensive procurement dashboard with status filters, progress bars, and lifecycle triggers (`Issue`, `Receive`, `Cancel`, `GRNs`).
- [x] **PO Modals (`CreatePurchaseOrderModal.jsx`, `ReceiveGoodsModal.jsx`, `ViewReceiptsModal.jsx`)**: Dynamic line-item drafting, warehouse dock receiving with lot attribution, and historical GRN audits.
- [x] **Products Master Table (`ProductsPage.jsx`)**: Added SKU tags, UOM, Cost/Selling prices, Gross Margin calculations, and pagination controls.
- [x] **Navigation & Route Integration**: Wired `/purchase-orders` into `Sidebar.jsx`, `AppRoutes.jsx`, and `api.js`.
- [x] **Frontend Build Verification**: `npm run build` succeeds in under 2.8 seconds with clean minified assets in `dist/`.

---

## 3. What Is Currently Broken or Pending
1. **Sales Orders (SO) & ATP**: Customer sales order reservation engine preventing stock over-allocation.
2. **Barcode & QR Scanner**: Camera-based scanner (`html5-qrcode`) and GS1-128 label generator (`JsBarcode`) for rapid intake.
3. **Organization-Level Multi-Tenancy**: Data is partitioned by `user_id`; multi-user company collaboration requires an `organization_id` layer (Phase 5).

---

## 4. Key Files Changed in Last Milestone

| Component | Path | Description |
| :--- | :--- | :--- |
| **Database Migration**| `inventory-backend/src/.../V16__purchase_orders_and_goods_receipts.sql` | PO, PO items, goods receipts, and receipt items tables |
| **Domain Entities** | `inventory-backend/src/.../entity/{PurchaseOrder,PurchaseOrderItem,GoodsReceipt,GoodsReceiptItem}.java` | Core supply chain entity models |
| **DTO Layer** | `inventory-backend/src/.../dto/{PurchaseOrderDto,PurchaseOrderItemDto,CreatePurchaseOrderRequest,ReceiveGoodsRequest,GoodsReceiptDto}.java` | Transfer objects for order lifecycles |
| **Repository Layer**| `inventory-backend/src/.../repository/impl/{PurchaseOrderRepositoryImpl,GoodsReceiptRepositoryImpl}.java` | Named parameter queries with row-level locks |
| **Service Layer** | `inventory-backend/src/.../service/impl/PurchaseOrderServiceImpl.java` | 3-way matching dock intake, inventory increments, and ledger records |
| **Controller Layer** | `inventory-backend/src/.../controller/PurchaseOrderController.java` | REST endpoints under `/orders/purchase` |
| **Test Suite** | `inventory-backend/src/.../controller/PurchaseOrderControllerTest.java` | 7 unit tests verifying PO creation, issuing, receiving, and cancellation |
| **Frontend Page** | `frontend/src/pages/PurchaseOrdersPage.jsx` | Purchase order dashboard with expandable item progress and filters |
| **Frontend Modals**| `frontend/src/components/orders/{CreatePurchaseOrderModal,ReceiveGoodsModal,ViewReceiptsModal}.jsx` | PO creation dialog, dock intake with lot FEFO, and GRN viewer |
| **Frontend Routing**| `frontend/src/{components/layout/Sidebar.jsx,routes/AppRoutes.jsx,services/api.js}` | Wired `/purchase-orders` route, icon, and API client |

---

## 5. Exact Next Step
- Begin Phase 4 Part B: Sales Orders (SO) & Available-to-Promise (ATP) engine (schema migration `V17`, customer sales order reservation state machine, and over-allocation prevention).
