# StockPilot — Project State

**Last Updated:** November 30, 2026  
**Current Milestone:** Phase 4 Complete (Purchase Orders, Goods Receiving, Sales Orders & ATP Reservation Engine Verified)  
**Tracked Repository:** [https://github.com/aaryan-paliwal/stockpilot.git](https://github.com/aaryan-paliwal/stockpilot.git) (`main` branch)

---

## 1. Executive Summary & Current Milestone
StockPilot has reached full completion of Phase 4 (Full Supply Chain Order Lifecycle: PO, GRN, SO, and ATP). 
Both upstream procurement (Purchase Orders $\to$ Goods Receiving Notes with 3-way matching, batch attribution, and ledger increments) and downstream customer demand (Sales Orders $\to$ Available-to-Promise reservation locking, over-allocation prevention, and dock shipment dispatching) are implemented, verified by unit tests, and fully accessible through reactive, production-grade React 19 UI screens.

---

## 2. What Is Completed & Verified

### Design System & Authentic Atlas UI Alignment
- [x] **Atlas UI Cartographic Field Notes Theme**: Restored authentic Warm Ivory paper (`#E8E0D2`, `#FAF8F5`, `#F4EFE6`), Deep Atlas Navy (`#0E1D61`), and Antique Gold (`#B89A5A`) across the entire frontend.
- [x] **Landing Page (`LandingPage.jsx`)**: Fully aligned with `frontend/prototypes/landing.html`, featuring cartographic grid backgrounds (`.bg-grid-pattern`), gold shimmer buttons (`.btn-gold-shimmer`), Atlas Edition badge, live system preview, feature cards, and pricing tiers.
- [x] **Main Layout & Navigation (`MainLayout.jsx`, `Navbar.jsx`, `Sidebar.jsx`)**: Fixed dark mode drift by defaulting to Warm Ivory paper, styled navigation bar with responsive drawer breakpoints, and preserved Atlas sidebar.
- [x] **Sales Orders Modals (`CreateSalesOrderModal.jsx`, `FulfillSalesOrderModal.jsx`, `ViewSalesShipmentsModal.jsx`)**: Restyled with Warm Ivory surfaces, Deep Atlas Navy headers, Antique Gold borders, and gold-sheen fulfillment triggers.
- [x] **Port Conflict Resolution**: Set dedicated frontend development port `5180` (`strictPort: true` in `vite.config.js`) avoiding occupied ports 5173/5174.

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
- [x] **Sales Orders & ATP Reservation Schema (`V17`)**: Authored `V17__sales_orders_and_atp_reservation.sql` introducing `reserved_qty` on `warehouse_inventory`, check constraints (`reserved_qty <= qty`), `sales_orders`, `sales_order_items`, `sales_shipments`, and `sales_shipment_items`.
- [x] **Available-to-Promise (ATP) Engine & REST APIs**: Built `WarehouseInventoryRepository.reserveStock()`, `fulfillStock()`, `releaseReservedStock()`, `SalesOrderRepositoryImpl`, `SalesShipmentRepositoryImpl`, `SalesOrderServiceImpl`, and `SalesOrderController` (`/orders/sales`).
- [x] **Backend Test Verification**: `SalesOrderControllerTest` (8/8 tests green) and `PurchaseOrderControllerTest` (7/7 tests green) pass (**15/15 tests green**); `./mvnw test-compile` compiles **189 source files with 0 errors**.

### Frontend (React 19 + Tailwind CSS 4)
- [x] **Warehouses Module (`WarehousesPage.jsx`)**: Multi-facility management, facility code generation, active/inactive toggles, and per-facility inventory balance modal.
- [x] **Transfers Module (`TransfersPage.jsx`)**: Manifest creation, inter-warehouse routing, and state machine transitions (`INITIATED` $\to$ `APPROVED` $\to$ `COMPLETED`/`CANCELLED`).
- [x] **Replenishment Reorder Modal (`ReorderModal.jsx`)**: Replaced `alert()` with a full replenishment PO generator modal with supplier and warehouse selection.
- [x] **Purchase Orders Management (`PurchaseOrdersPage.jsx`)**: Comprehensive procurement dashboard with status filters, progress bars, and lifecycle triggers (`Issue`, `Receive`, `Cancel`, `GRNs`).
- [x] **PO Modals (`CreatePurchaseOrderModal.jsx`, `ReceiveGoodsModal.jsx`, `ViewReceiptsModal.jsx`)**: Dynamic line-item drafting, warehouse dock receiving with lot attribution, and historical GRN audits.
- [x] **Sales Orders & ATP Management (`SalesOrdersPage.jsx`)**: Comprehensive sales dashboard with status filters, revenue KPIs, search, and lifecycle triggers (`Confirm & Reserve ATP`, `Fulfill / Ship`, `Cancel`, `Shipments`).
- [x] **SO Modals (`CreateSalesOrderModal.jsx`, `FulfillSalesOrderModal.jsx`, `ViewSalesShipmentsModal.jsx`)**: Dynamic line-item drafting with live real-time ATP badge checks, dock dispatch fulfillment, and historical shipment manifests.
- [x] **Products Master Table (`ProductsPage.jsx`)**: Added SKU tags, UOM, Cost/Selling prices, Gross Margin calculations, and pagination controls.
- [x] **Navigation & Route Integration**: Wired `/purchase-orders` and `/sales-orders` into `Sidebar.jsx`, `AppRoutes.jsx`, and `api.js`.
- [x] **Frontend Build Verification**: `npm run build` succeeds in 2.25 seconds with clean minified assets in `dist/`.

---

## 3. What Is Currently Broken or Pending
1. **Barcode & QR Scanner**: Camera-based scanner (`html5-qrcode`) and GS1-128 label generator (`JsBarcode`) for rapid intake.
2. **Organization-Level Multi-Tenancy**: Data is partitioned by `user_id`; multi-user company collaboration requires an `organization_id` layer (Phase 5).
3. **Batch UI Management**: Dedicated frontend screens for inspecting expiring lots and lot allocation during stock movements.

---

## 4. Key Files Changed in Last Milestone

| Component | Path | Description |
| :--- | :--- | :--- |
| **Database Migration**| `inventory-backend/src/.../V17__sales_orders_and_atp_reservation.sql` | Added `reserved_qty` to `warehouse_inventory`, created `sales_orders`, `sales_order_items`, `sales_shipments`, and `sales_shipment_items` |
| **Domain Entities** | `inventory-backend/src/.../entity/{SalesOrder,SalesOrderItem,SalesShipment,SalesShipmentItem,WarehouseInventory}.java` | Core sales order, dispatch, and ATP inventory models |
| **DTO Layer** | `inventory-backend/src/.../dto/{SalesOrderDto,SalesOrderItemDto,CreateSalesOrderRequest,FulfillSalesOrderRequest,SalesShipmentDto,SalesShipmentItemDto,AtpResponseDto}.java` | Data transfer objects for order lifecycles and ATP calculation |
| **Repository Layer**| `inventory-backend/src/.../repository/impl/{SalesOrderRepositoryImpl,SalesShipmentRepositoryImpl,WarehouseInventoryRepositoryImpl}.java` | Named parameter queries with row locks, ATP reservation, and fulfillment queries |
| **Service Layer** | `inventory-backend/src/.../service/impl/SalesOrderServiceImpl.java` | ATP stock reservation engine, over-allocation prevention, and dispatch ledger recording |
| **Controller Layer** | `inventory-backend/src/.../controller/SalesOrderController.java` | REST endpoints under `/orders/sales` |
| **Test Suite** | `inventory-backend/src/.../controller/SalesOrderControllerTest.java` | 8 unit tests verifying order creation, ATP confirmation, cancellation, fulfillment, and ATP queries |
| **Frontend Page** | `frontend/src/pages/SalesOrdersPage.jsx` | Sales order dashboard with fulfillment progress, ATP indicators, and filters |
| **Frontend Modals**| `frontend/src/components/orders/{CreateSalesOrderModal,FulfillSalesOrderModal,ViewSalesShipmentsModal}.jsx` | SO drafting with live ATP stock checks, dock fulfillment modal, and shipment inspection |
| **Frontend Routing**| `frontend/src/{components/layout/Sidebar.jsx,routes/AppRoutes.jsx,services/api.js}` | Wired `/sales-orders` route, icon, and API client |

---

## 5. Exact Next Step
- Implement Barcode & QR Scanner module (`html5-qrcode` camera intake and `JsBarcode` GS1-128 label generator) or transition to Phase 5: Organization Multi-Tenancy & Team Collaboration.
