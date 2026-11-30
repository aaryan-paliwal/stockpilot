package com.stockiq.inventory.service.impl;

import com.stockiq.inventory.common.enums.ErrorMessageCodeEnum;
import com.stockiq.inventory.common.enums.HttpStatusCodeEnum;
import com.stockiq.inventory.common.enums.audit.AuditAction;
import com.stockiq.inventory.common.enums.audit.AuditEntityType;
import com.stockiq.inventory.common.enums.order.SalesOrderStatus;
import com.stockiq.inventory.common.exception.GeneralStatusCodeErrorException;
import com.stockiq.inventory.common.util.ActivityLog;
import com.stockiq.inventory.common.util.ErrorMessage;
import com.stockiq.inventory.common.util.SecurityUtils;
import com.stockiq.inventory.dto.*;
import com.stockiq.inventory.entity.*;
import com.stockiq.inventory.repository.*;
import com.stockiq.inventory.service.AuditTrailService;
import com.stockiq.inventory.service.SalesOrderService;
import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class SalesOrderServiceImpl implements SalesOrderService {

  private static final String SERVICE_IMPL = "sales_order_service_impl";
  private static final String INIT_LOG = "init_log";
  private static final String EXCEPTION_LOG = "exception_log";

  private final SalesOrderRepository salesOrderRepository;
  private final SalesShipmentRepository salesShipmentRepository;
  private final WarehouseRepository warehouseRepository;
  private final ProductRepository productRepository;
  private final WarehouseInventoryRepository warehouseInventoryRepository;
  private final ProductBatchRepository productBatchRepository;
  private final BatchInventoryRepository batchInventoryRepository;
  private final StockRepository stockRepository;
  private final AuditTrailService auditTrailService;

  public SalesOrderServiceImpl(
      SalesOrderRepository salesOrderRepository,
      SalesShipmentRepository salesShipmentRepository,
      WarehouseRepository warehouseRepository,
      ProductRepository productRepository,
      WarehouseInventoryRepository warehouseInventoryRepository,
      ProductBatchRepository productBatchRepository,
      BatchInventoryRepository batchInventoryRepository,
      StockRepository stockRepository,
      AuditTrailService auditTrailService) {
    this.salesOrderRepository = salesOrderRepository;
    this.salesShipmentRepository = salesShipmentRepository;
    this.warehouseRepository = warehouseRepository;
    this.productRepository = productRepository;
    this.warehouseInventoryRepository = warehouseInventoryRepository;
    this.productBatchRepository = productBatchRepository;
    this.batchInventoryRepository = batchInventoryRepository;
    this.stockRepository = stockRepository;
    this.auditTrailService = auditTrailService;
  }

  @Override
  public SalesOrderDto createSalesOrder(
      String correlationId, String logKey, CreateSalesOrderRequest request)
      throws GeneralStatusCodeErrorException {
    try {
      ActivityLog.logInfo(correlationId, logKey, SERVICE_IMPL, INIT_LOG);
      Long userId = SecurityUtils.requireAuthenticatedUserId();

      // 1. Validate Fulfillment Warehouse
      Warehouse warehouse =
          warehouseRepository
              .findById(correlationId, logKey, request.getWarehouseId())
              .orElseThrow(
                  () ->
                      new GeneralStatusCodeErrorException(
                          new ErrorMessage(
                              "Warehouse not found with ID: " + request.getWarehouseId(),
                              "Warehouse Not Found",
                              HttpStatus.NOT_FOUND,
                              HttpStatusCodeEnum.NOT_FOUND.getValue(),
                              ErrorMessageCodeEnum.DATA_NOT_FOUND.getCode(),
                              new Date().toString(),
                              null)));

      if (!warehouse.isActive()) {
        throw new GeneralStatusCodeErrorException(
            new ErrorMessage(
                "Cannot create sales order for inactive warehouse: " + warehouse.getName(),
                "Inactive Warehouse",
                HttpStatus.BAD_REQUEST,
                HttpStatusCodeEnum.BAD_REQUEST.getValue(),
                ErrorMessageCodeEnum.VALIDATION_ERROR.getCode(),
                new Date().toString(),
                null));
      }

      // 2. Validate Products and calculate total amount
      BigDecimal totalAmount = BigDecimal.ZERO;
      for (CreateSalesOrderRequest.CreateSalesOrderItemRequest itemReq : request.getItems()) {
        ProductDto product =
            productRepository
                .findById(correlationId, logKey, itemReq.getProductId())
                .orElseThrow(
                    () ->
                        new GeneralStatusCodeErrorException(
                            new ErrorMessage(
                                "Product not found with ID: " + itemReq.getProductId(),
                                "Product Not Found",
                                HttpStatus.NOT_FOUND,
                                HttpStatusCodeEnum.NOT_FOUND.getValue(),
                                ErrorMessageCodeEnum.DATA_NOT_FOUND.getCode(),
                                new Date().toString(),
                                null)));

        if (itemReq.getOrderedQty() <= 0) {
          throw new GeneralStatusCodeErrorException(
              new ErrorMessage(
                  "Ordered quantity must be greater than zero for product: " + product.getName(),
                  "Invalid Quantity",
                  HttpStatus.BAD_REQUEST,
                  HttpStatusCodeEnum.BAD_REQUEST.getValue(),
                  ErrorMessageCodeEnum.VALIDATION_ERROR.getCode(),
                  new Date().toString(),
                  null));
        }

        BigDecimal unitPrice =
            itemReq.getUnitPrice() != null ? itemReq.getUnitPrice() : product.getSellingPrice();
        if (unitPrice == null || unitPrice.compareTo(BigDecimal.ZERO) < 0) {
          unitPrice = BigDecimal.ZERO;
        }

        BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(itemReq.getOrderedQty()));
        totalAmount = totalAmount.add(lineTotal);
      }

      // 3. Generate unique SO Number
      String timestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
      String randomHex =
          UUID.randomUUID().toString().replace("-", "").substring(0, 4).toUpperCase();
      String soNumber = "SO-" + timestamp + "-" + randomHex;

      // 4. Save Sales Order
      SalesOrder so =
          SalesOrder.builder()
              .userId(userId)
              .soNumber(soNumber)
              .customerName(request.getCustomerName().trim())
              .customerEmail(
                  request.getCustomerEmail() != null ? request.getCustomerEmail().trim() : null)
              .customerPhone(
                  request.getCustomerPhone() != null ? request.getCustomerPhone().trim() : null)
              .shippingAddress(
                  request.getShippingAddress() != null ? request.getShippingAddress().trim() : null)
              .warehouseId(request.getWarehouseId())
              .status(SalesOrderStatus.DRAFT.name())
              .totalAmount(totalAmount)
              .orderDate(java.time.LocalDate.now())
              .expectedShipDate(request.getExpectedShipDate())
              .notes(request.getNotes())
              .createdBy(String.valueOf(userId))
              .build();

      long orderId = salesOrderRepository.save(correlationId, logKey, so);

      // 5. Save Line Items
      for (CreateSalesOrderRequest.CreateSalesOrderItemRequest itemReq : request.getItems()) {
        ProductDto product =
            productRepository.findById(correlationId, logKey, itemReq.getProductId()).orElseThrow();
        BigDecimal unitPrice =
            itemReq.getUnitPrice() != null ? itemReq.getUnitPrice() : product.getSellingPrice();
        if (unitPrice == null || unitPrice.compareTo(BigDecimal.ZERO) < 0) {
          unitPrice = BigDecimal.ZERO;
        }
        BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(itemReq.getOrderedQty()));

        SalesOrderItem item =
            SalesOrderItem.builder()
                .salesOrderId(orderId)
                .userId(userId)
                .productId(itemReq.getProductId())
                .orderedQty(itemReq.getOrderedQty())
                .reservedQty(0)
                .shippedQty(0)
                .unitPrice(unitPrice)
                .totalPrice(lineTotal)
                .build();
        salesOrderRepository.saveItem(correlationId, logKey, item);
      }

      auditTrailService.record(
          correlationId,
          logKey,
          AuditAction.CREATE,
          AuditEntityType.STOCK,
          orderId,
          soNumber,
          null,
          "DRAFT");

      // 6. Handle auto-confirmation if requested
      if (request.isAutoConfirm()) {
        return confirmSalesOrder(correlationId, logKey, orderId);
      }

      return getSalesOrderById(correlationId, logKey, orderId);
    } catch (GeneralStatusCodeErrorException e) {
      throw e;
    } catch (Exception e) {
      ActivityLog.logError(correlationId, logKey, SERVICE_IMPL, EXCEPTION_LOG, e.getMessage());
      throw new GeneralStatusCodeErrorException(
          new ErrorMessage(
              "Failed to create sales order: " + e.getMessage(),
              "Sales Order Creation Failed",
              HttpStatus.INTERNAL_SERVER_ERROR,
              HttpStatusCodeEnum.INTERNAL_SERVER_ERROR.getValue(),
              ErrorMessageCodeEnum.INTERNAL_SERVER_ERROR.getCode(),
              new Date().toString(),
              null));
    }
  }

  @Override
  public SalesOrderDto confirmSalesOrder(String correlationId, String logKey, long id)
      throws GeneralStatusCodeErrorException {
    try {
      ActivityLog.logInfo(correlationId, logKey, SERVICE_IMPL, INIT_LOG);
      Long userId = SecurityUtils.requireAuthenticatedUserId();

      // 1. Lock Sales Order Header
      SalesOrder so =
          salesOrderRepository
              .findByIdForUpdate(correlationId, logKey, id)
              .orElseThrow(
                  () ->
                      new GeneralStatusCodeErrorException(
                          new ErrorMessage(
                              "Sales order not found with ID: " + id,
                              "SO Not Found",
                              HttpStatus.NOT_FOUND,
                              HttpStatusCodeEnum.NOT_FOUND.getValue(),
                              ErrorMessageCodeEnum.DATA_NOT_FOUND.getCode(),
                              new Date().toString(),
                              null)));

      if (!SalesOrderStatus.DRAFT.name().equalsIgnoreCase(so.getStatus())) {
        throw new GeneralStatusCodeErrorException(
            new ErrorMessage(
                "Cannot confirm sales order in status: " + so.getStatus(),
                "Invalid SO Status",
                HttpStatus.BAD_REQUEST,
                HttpStatusCodeEnum.BAD_REQUEST.getValue(),
                ErrorMessageCodeEnum.VALIDATION_ERROR.getCode(),
                new Date().toString(),
                null));
      }

      Warehouse warehouse =
          warehouseRepository
              .findById(correlationId, logKey, so.getWarehouseId())
              .orElseThrow();

      // 2. Fetch line items
      List<SalesOrderItemDto> itemDtos =
          salesOrderRepository.findItemsBySoId(correlationId, logKey, id);

      // 3. ATP Check & Stock Reservation Engine
      for (SalesOrderItemDto itemDto : itemDtos) {
        SalesOrderItem item =
            salesOrderRepository
                .findItemByIdForUpdate(correlationId, logKey, itemDto.getId())
                .orElseThrow();

        Optional<WarehouseInventory> invOpt =
            warehouseInventoryRepository.findByWarehouseAndProductForUpdate(
                correlationId, logKey, so.getWarehouseId(), item.getProductId());

        int currentOnHand = invOpt.map(WarehouseInventory::getQty).orElse(0);
        int currentReserved = invOpt.map(WarehouseInventory::getReservedQty).orElse(0);
        int availableAtp = Math.max(0, currentOnHand - currentReserved);

        // Check if sufficient ATP exists
        if (availableAtp < item.getOrderedQty()) {
          throw new GeneralStatusCodeErrorException(
              new ErrorMessage(
                  "Insufficient Available-to-Promise (ATP) stock for product "
                      + itemDto.getProductName()
                      + " (SKU: "
                      + itemDto.getProductSku()
                      + ") in facility "
                      + warehouse.getName()
                      + ". Requested: "
                      + item.getOrderedQty()
                      + ", Available ATP: "
                      + availableAtp
                      + " (On-Hand: "
                      + currentOnHand
                      + ", Already Reserved: "
                      + currentReserved
                      + ")",
                  "Insufficient ATP Stock Reservation",
                  HttpStatus.CONFLICT,
                  HttpStatusCodeEnum.CONFLICT.getValue(),
                  ErrorMessageCodeEnum.STOCK_UPDATE_FAILED.getCode(),
                  new Date().toString(),
                  null));
        }

        // Reserve stock on warehouse inventory
        warehouseInventoryRepository.reserveStock(
            correlationId, logKey, so.getWarehouseId(), item.getProductId(), item.getOrderedQty());

        // Update item reserved quantity
        item.setReservedQty(item.getOrderedQty());
        salesOrderRepository.updateItem(correlationId, logKey, item);
      }

      // 4. Update order header status
      so.setStatus(SalesOrderStatus.CONFIRMED.name());
      so.setConfirmedAt(Timestamp.valueOf(LocalDateTime.now()));
      salesOrderRepository.update(correlationId, logKey, so);

      auditTrailService.record(
          correlationId,
          logKey,
          AuditAction.UPDATE,
          AuditEntityType.STOCK,
          so.getId(),
          so.getSoNumber(),
          "DRAFT",
          "CONFIRMED");

      return getSalesOrderById(correlationId, logKey, id);
    } catch (GeneralStatusCodeErrorException e) {
      throw e;
    } catch (Exception e) {
      ActivityLog.logError(correlationId, logKey, SERVICE_IMPL, EXCEPTION_LOG, e.getMessage());
      throw new GeneralStatusCodeErrorException(
          new ErrorMessage(
              "Failed to confirm sales order: " + e.getMessage(),
              "SO Confirmation Error",
              HttpStatus.INTERNAL_SERVER_ERROR,
              HttpStatusCodeEnum.INTERNAL_SERVER_ERROR.getValue(),
              ErrorMessageCodeEnum.INTERNAL_SERVER_ERROR.getCode(),
              new Date().toString(),
              null));
    }
  }

  @Override
  public SalesOrderDto cancelSalesOrder(
      String correlationId, String logKey, long id, String reason)
      throws GeneralStatusCodeErrorException {
    try {
      ActivityLog.logInfo(correlationId, logKey, SERVICE_IMPL, INIT_LOG);

      SalesOrder so =
          salesOrderRepository
              .findByIdForUpdate(correlationId, logKey, id)
              .orElseThrow(
                  () ->
                      new GeneralStatusCodeErrorException(
                          new ErrorMessage(
                              "Sales order not found with ID: " + id,
                              "SO Not Found",
                              HttpStatus.NOT_FOUND,
                              HttpStatusCodeEnum.NOT_FOUND.getValue(),
                              ErrorMessageCodeEnum.DATA_NOT_FOUND.getCode(),
                              new Date().toString(),
                              null)));

      if (SalesOrderStatus.SHIPPED.name().equalsIgnoreCase(so.getStatus())) {
        throw new GeneralStatusCodeErrorException(
            new ErrorMessage(
                "Cannot cancel a fully shipped sales order",
                "Invalid SO Cancellation",
                HttpStatus.BAD_REQUEST,
                HttpStatusCodeEnum.BAD_REQUEST.getValue(),
                ErrorMessageCodeEnum.VALIDATION_ERROR.getCode(),
                new Date().toString(),
                null));
      }

      if (SalesOrderStatus.CANCELLED.name().equalsIgnoreCase(so.getStatus())) {
        throw new GeneralStatusCodeErrorException(
            new ErrorMessage(
                "Sales order is already cancelled",
                "Already Cancelled",
                HttpStatus.BAD_REQUEST,
                HttpStatusCodeEnum.BAD_REQUEST.getValue(),
                ErrorMessageCodeEnum.VALIDATION_ERROR.getCode(),
                new Date().toString(),
                null));
      }

      // If order was CONFIRMED or PARTIALLY_SHIPPED, release active reserved stock back to ATP
      if (SalesOrderStatus.CONFIRMED.name().equalsIgnoreCase(so.getStatus())
          || SalesOrderStatus.PARTIALLY_SHIPPED.name().equalsIgnoreCase(so.getStatus())) {
        List<SalesOrderItemDto> itemDtos =
            salesOrderRepository.findItemsBySoId(correlationId, logKey, id);

        for (SalesOrderItemDto itemDto : itemDtos) {
          SalesOrderItem item =
              salesOrderRepository
                  .findItemByIdForUpdate(correlationId, logKey, itemDto.getId())
                  .orElseThrow();

          int activeReserved = item.getReservedQty();
          if (activeReserved > 0) {
            warehouseInventoryRepository.releaseReservedStock(
                correlationId, logKey, so.getWarehouseId(), item.getProductId(), activeReserved);
            item.setReservedQty(0);
            salesOrderRepository.updateItem(correlationId, logKey, item);
          }
        }
      }

      String prevStatus = so.getStatus();
      so.setStatus(SalesOrderStatus.CANCELLED.name());
      if (reason != null && !reason.trim().isEmpty()) {
        String existingNotes = so.getNotes() != null ? so.getNotes() + " | " : "";
        so.setNotes(existingNotes + "Cancellation reason: " + reason.trim());
      }
      salesOrderRepository.update(correlationId, logKey, so);

      auditTrailService.record(
          correlationId,
          logKey,
          AuditAction.UPDATE,
          AuditEntityType.STOCK,
          so.getId(),
          so.getSoNumber(),
          prevStatus,
          "CANCELLED");

      return getSalesOrderById(correlationId, logKey, id);
    } catch (GeneralStatusCodeErrorException e) {
      throw e;
    } catch (Exception e) {
      ActivityLog.logError(correlationId, logKey, SERVICE_IMPL, EXCEPTION_LOG, e.getMessage());
      throw new GeneralStatusCodeErrorException(
          new ErrorMessage(
              "Failed to cancel sales order: " + e.getMessage(),
              "SO Cancellation Error",
              HttpStatus.INTERNAL_SERVER_ERROR,
              HttpStatusCodeEnum.INTERNAL_SERVER_ERROR.getValue(),
              ErrorMessageCodeEnum.INTERNAL_SERVER_ERROR.getCode(),
              new Date().toString(),
              null));
    }
  }

  @Override
  public SalesShipmentDto fulfillSalesOrder(
      String correlationId, String logKey, long id, FulfillSalesOrderRequest request)
      throws GeneralStatusCodeErrorException {
    try {
      ActivityLog.logInfo(correlationId, logKey, SERVICE_IMPL, INIT_LOG);
      Long userId = SecurityUtils.requireAuthenticatedUserId();
      String userIdentifier = String.valueOf(userId);

      // 1. Lock Sales Order Header
      SalesOrder so =
          salesOrderRepository
              .findByIdForUpdate(correlationId, logKey, id)
              .orElseThrow(
                  () ->
                      new GeneralStatusCodeErrorException(
                          new ErrorMessage(
                              "Sales order not found with ID: " + id,
                              "SO Not Found",
                              HttpStatus.NOT_FOUND,
                              HttpStatusCodeEnum.NOT_FOUND.getValue(),
                              ErrorMessageCodeEnum.DATA_NOT_FOUND.getCode(),
                              new Date().toString(),
                              null)));

      if (!SalesOrderStatus.CONFIRMED.name().equalsIgnoreCase(so.getStatus())
          && !SalesOrderStatus.PARTIALLY_SHIPPED.name().equalsIgnoreCase(so.getStatus())) {
        throw new GeneralStatusCodeErrorException(
            new ErrorMessage(
                "Cannot fulfill sales order in status: "
                    + so.getStatus()
                    + ". Order must be CONFIRMED or PARTIALLY_SHIPPED.",
                "Invalid Status for Fulfillment",
                HttpStatus.BAD_REQUEST,
                HttpStatusCodeEnum.BAD_REQUEST.getValue(),
                ErrorMessageCodeEnum.STOCK_UPDATE_FAILED.getCode(),
                new Date().toString(),
                null));
      }

      // 2. Generate unique Shipment Number
      String timestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
      String randomHex =
          UUID.randomUUID().toString().replace("-", "").substring(0, 4).toUpperCase();
      String shipmentNumber = "SHP-" + timestamp + "-" + randomHex;

      // 3. Create SalesShipment Header
      SalesShipment shipment =
          SalesShipment.builder()
              .userId(userId)
              .salesOrderId(so.getId())
              .shipmentNumber(shipmentNumber)
              .warehouseId(so.getWarehouseId())
              .carrier(request.getCarrier() != null ? request.getCarrier().trim() : null)
              .trackingNumber(
                  request.getTrackingNumber() != null ? request.getTrackingNumber().trim() : null)
              .shippedBy(userIdentifier)
              .notes(request.getNotes())
              .build();

      long shipmentId = salesShipmentRepository.saveShipment(correlationId, logKey, shipment);
      List<SalesShipmentItemDto> shipmentItemDtos = new ArrayList<>();

      // 4. Process each dispatch line item
      for (FulfillSalesOrderRequest.FulfillItemRequest itemReq : request.getItems()) {
        SalesOrderItem item =
            salesOrderRepository
                .findItemByIdForUpdate(correlationId, logKey, itemReq.getSalesOrderItemId())
                .orElseThrow(
                    () ->
                        new GeneralStatusCodeErrorException(
                            new ErrorMessage(
                                "SO Line item not found with ID: "
                                    + itemReq.getSalesOrderItemId(),
                                "Line Item Not Found",
                                HttpStatus.NOT_FOUND,
                                HttpStatusCodeEnum.NOT_FOUND.getValue(),
                                ErrorMessageCodeEnum.DATA_NOT_FOUND.getCode(),
                                new Date().toString(),
                                null)));

        if (item.getSalesOrderId() != so.getId()) {
          throw new GeneralStatusCodeErrorException(
              new ErrorMessage(
                  "Line item "
                      + item.getId()
                      + " does not belong to sales order "
                      + so.getId(),
                  "Mismatched Line Item",
                  HttpStatus.BAD_REQUEST,
                  HttpStatusCodeEnum.BAD_REQUEST.getValue(),
                  ErrorMessageCodeEnum.VALIDATION_ERROR.getCode(),
                  new Date().toString(),
                  null));
        }

        int remainingQty = item.getOrderedQty() - item.getShippedQty();
        if (itemReq.getQtyToShip() > remainingQty) {
          throw new GeneralStatusCodeErrorException(
              new ErrorMessage(
                  "Quantity to ship ("
                      + itemReq.getQtyToShip()
                      + ") exceeds remaining ordered quantity ("
                      + remainingQty
                      + ") for product ID "
                      + item.getProductId(),
                  "Over-Fulfillment Disallowed",
                  HttpStatus.BAD_REQUEST,
                  HttpStatusCodeEnum.BAD_REQUEST.getValue(),
                  ErrorMessageCodeEnum.STOCK_UPDATE_FAILED.getCode(),
                  new Date().toString(),
                  null));
        }

        // Handle Lot/Batch attribution if specified
        Long batchId = null;
        if (itemReq.getBatchId() != null && itemReq.getBatchId() > 0) {
          batchId = itemReq.getBatchId();
        } else if (itemReq.getBatchNumber() != null && !itemReq.getBatchNumber().trim().isEmpty()) {
          String cleanBatchNum = itemReq.getBatchNumber().trim().toUpperCase();
          Optional<ProductBatch> existingBatch =
              productBatchRepository.findByProductAndBatchNumber(
                  correlationId, logKey, item.getProductId(), cleanBatchNum);
          if (existingBatch.isPresent()) {
            batchId = existingBatch.get().getId();
          }
        }

        if (batchId != null) {
          Optional<BatchInventory> batchInv =
              batchInventoryRepository.findByBatchAndWarehouseForUpdate(
                  correlationId, logKey, batchId, so.getWarehouseId());
          if (batchInv.isPresent()) {
            int newBatchQty = Math.max(0, batchInv.get().getQty() - itemReq.getQtyToShip());
            batchInventoryRepository.updateQty(
                correlationId, logKey, batchId, so.getWarehouseId(), newBatchQty);
          }
        }

        // Deduct from Warehouse Inventory (both on-hand qty and reserved_qty)
        warehouseInventoryRepository.fulfillStock(
            correlationId, logKey, so.getWarehouseId(), item.getProductId(), itemReq.getQtyToShip());

        // Deduct from Master Product quantity
        Product product =
            productRepository
                .findByIdForUpdate(correlationId, logKey, item.getProductId())
                .orElseThrow();
        int prevProductQty = product.getQty();
        int newProductQty = Math.max(0, prevProductQty - itemReq.getQtyToShip());
        product.setQty(newProductQty);
        productRepository.update(correlationId, logKey, product);

        // Record Immutable Stock Ledger Transaction (STOCK_OUT)
        Stock stockMovement =
            Stock.builder()
                .userId(userId)
                .warehouseId(so.getWarehouseId())
                .batchId(batchId)
                .type(0) // MovementType.STOCK_OUT.getValue()
                .typeName("STOCK_OUT")
                .productId(item.getProductId())
                .qty(itemReq.getQtyToShip())
                .previousQty(prevProductQty)
                .resultingQty(newProductQty)
                .reasonReference(
                    "Sales Order Dispatch: "
                        + shipmentNumber
                        + " (SO: "
                        + so.getSoNumber()
                        + ", Customer: "
                        + so.getCustomerName()
                        + ")")
                .createdBy(userIdentifier)
                .build();
        stockRepository.save(correlationId, logKey, stockMovement);

        // Update Line Item: increment shipped_qty, decrement reserved_qty
        item.setShippedQty(item.getShippedQty() + itemReq.getQtyToShip());
        item.setReservedQty(Math.max(0, item.getReservedQty() - itemReq.getQtyToShip()));
        salesOrderRepository.updateItem(correlationId, logKey, item);

        // Save Sales Shipment Item
        SalesShipmentItem shpItem =
            SalesShipmentItem.builder()
                .salesShipmentId(shipmentId)
                .salesOrderItemId(item.getId())
                .userId(userId)
                .productId(item.getProductId())
                .shippedQty(itemReq.getQtyToShip())
                .batchId(batchId)
                .build();
        long shpItemId = salesShipmentRepository.saveShipmentItem(correlationId, logKey, shpItem);

        ProductDto prodDto =
            productRepository.findById(correlationId, logKey, item.getProductId()).orElseThrow();
        shipmentItemDtos.add(
            SalesShipmentItemDto.builder()
                .id(shpItemId)
                .salesShipmentId(shipmentId)
                .salesOrderItemId(item.getId())
                .productId(item.getProductId())
                .productName(prodDto.getName())
                .productSku(prodDto.getSku())
                .batchId(batchId)
                .batchNumber(itemReq.getBatchNumber())
                .shippedQty(itemReq.getQtyToShip())
                .build());
      }

      // 5. Check if all SO items are completely fulfilled
      List<SalesOrderItemDto> allItems =
          salesOrderRepository.findItemsBySoId(correlationId, logKey, so.getId());
      boolean fullyShipped =
          allItems.stream().allMatch(it -> it.getShippedQty() >= it.getOrderedQty());

      if (fullyShipped) {
        so.setStatus(SalesOrderStatus.SHIPPED.name());
        so.setCompletedAt(Timestamp.valueOf(LocalDateTime.now()));
      } else {
        so.setStatus(SalesOrderStatus.PARTIALLY_SHIPPED.name());
      }
      salesOrderRepository.update(correlationId, logKey, so);

      auditTrailService.record(
          correlationId,
          logKey,
          AuditAction.STOCK_OUT,
          AuditEntityType.STOCK,
          so.getId(),
          shipmentNumber,
          null,
          so.getStatus());

      Warehouse warehouse =
          warehouseRepository.findById(correlationId, logKey, so.getWarehouseId()).orElseThrow();

      return SalesShipmentDto.builder()
          .id(shipmentId)
          .salesOrderId(so.getId())
          .soNumber(so.getSoNumber())
          .shipmentNumber(shipmentNumber)
          .warehouseId(so.getWarehouseId())
          .warehouseCode(warehouse.getCode())
          .warehouseName(warehouse.getName())
          .carrier(shipment.getCarrier())
          .trackingNumber(shipment.getTrackingNumber())
          .shippedBy(shipment.getShippedBy())
          .notes(shipment.getNotes())
          .shippedAt(LocalDateTime.now().toString())
          .items(shipmentItemDtos)
          .build();
    } catch (GeneralStatusCodeErrorException e) {
      throw e;
    } catch (Exception e) {
      ActivityLog.logError(correlationId, logKey, SERVICE_IMPL, EXCEPTION_LOG, e.getMessage());
      throw new GeneralStatusCodeErrorException(
          new ErrorMessage(
              "Failed to fulfill sales order: " + e.getMessage(),
              "Sales Order Fulfillment Error",
              HttpStatus.INTERNAL_SERVER_ERROR,
              HttpStatusCodeEnum.INTERNAL_SERVER_ERROR.getValue(),
              ErrorMessageCodeEnum.INTERNAL_SERVER_ERROR.getCode(),
              new Date().toString(),
              null));
    }
  }

  @Override
  public AtpResponseDto checkAtp(
      String correlationId, String logKey, long warehouseId, long productId)
      throws GeneralStatusCodeErrorException {
    try {
      ActivityLog.logInfo(correlationId, logKey, SERVICE_IMPL, INIT_LOG);
      SecurityUtils.requireAuthenticatedUserId();

      Warehouse warehouse =
          warehouseRepository
              .findById(correlationId, logKey, warehouseId)
              .orElseThrow(
                  () ->
                      new GeneralStatusCodeErrorException(
                          new ErrorMessage(
                              "Warehouse not found with ID: " + warehouseId,
                              "Warehouse Not Found",
                              HttpStatus.NOT_FOUND,
                              HttpStatusCodeEnum.NOT_FOUND.getValue(),
                              ErrorMessageCodeEnum.DATA_NOT_FOUND.getCode(),
                              new Date().toString(),
                              null)));

      ProductDto product =
          productRepository
              .findById(correlationId, logKey, productId)
              .orElseThrow(
                  () ->
                      new GeneralStatusCodeErrorException(
                          new ErrorMessage(
                              "Product not found with ID: " + productId,
                              "Product Not Found",
                              HttpStatus.NOT_FOUND,
                              HttpStatusCodeEnum.NOT_FOUND.getValue(),
                              ErrorMessageCodeEnum.DATA_NOT_FOUND.getCode(),
                              new Date().toString(),
                              null)));

      Optional<WarehouseInventory> invOpt =
          warehouseInventoryRepository.findByWarehouseAndProduct(
              correlationId, logKey, warehouseId, productId);

      int onHand = invOpt.map(WarehouseInventory::getQty).orElse(0);
      int reserved = invOpt.map(WarehouseInventory::getReservedQty).orElse(0);
      int atp = Math.max(0, onHand - reserved);

      return AtpResponseDto.builder()
          .warehouseId(warehouse.getId())
          .warehouseCode(warehouse.getCode())
          .warehouseName(warehouse.getName())
          .productId(product.getId())
          .productSku(product.getSku())
          .productName(product.getName())
          .onHandQty(onHand)
          .reservedQty(reserved)
          .atpQty(atp)
          .build();
    } catch (GeneralStatusCodeErrorException e) {
      throw e;
    } catch (Exception e) {
      ActivityLog.logError(correlationId, logKey, SERVICE_IMPL, EXCEPTION_LOG, e.getMessage());
      throw new GeneralStatusCodeErrorException(
          new ErrorMessage(
              "Failed to check ATP: " + e.getMessage(),
              "ATP Check Error",
              HttpStatus.INTERNAL_SERVER_ERROR,
              HttpStatusCodeEnum.INTERNAL_SERVER_ERROR.getValue(),
              ErrorMessageCodeEnum.INTERNAL_SERVER_ERROR.getCode(),
              new Date().toString(),
              null));
    }
  }

  @Override
  public SalesOrderDto getSalesOrderById(String correlationId, String logKey, long id)
      throws GeneralStatusCodeErrorException {
    try {
      ActivityLog.logInfo(correlationId, logKey, SERVICE_IMPL, INIT_LOG);
      SalesOrderDto dto =
          salesOrderRepository
              .findDtoById(correlationId, logKey, id)
              .orElseThrow(
                  () ->
                      new GeneralStatusCodeErrorException(
                          new ErrorMessage(
                              "Sales order not found with ID: " + id,
                              "SO Not Found",
                              HttpStatus.NOT_FOUND,
                              HttpStatusCodeEnum.NOT_FOUND.getValue(),
                              ErrorMessageCodeEnum.DATA_NOT_FOUND.getCode(),
                              new Date().toString(),
                              null)));

      List<SalesOrderItemDto> items =
          salesOrderRepository.findItemsBySoId(correlationId, logKey, id);
      dto.setItems(items);

      int totalOrdered = items.stream().mapToInt(SalesOrderItemDto::getOrderedQty).sum();
      int totalReserved = items.stream().mapToInt(SalesOrderItemDto::getReservedQty).sum();
      int totalShipped = items.stream().mapToInt(SalesOrderItemDto::getShippedQty).sum();
      dto.setItemsCount(items.size());
      dto.setTotalOrderedQty(totalOrdered);
      dto.setTotalReservedQty(totalReserved);
      dto.setTotalShippedQty(totalShipped);

      return dto;
    } catch (GeneralStatusCodeErrorException e) {
      throw e;
    } catch (Exception e) {
      ActivityLog.logError(correlationId, logKey, SERVICE_IMPL, EXCEPTION_LOG, e.getMessage());
      throw new GeneralStatusCodeErrorException(
          new ErrorMessage(
              "Failed to get sales order: " + e.getMessage(),
              "SO Fetch Error",
              HttpStatus.INTERNAL_SERVER_ERROR,
              HttpStatusCodeEnum.INTERNAL_SERVER_ERROR.getValue(),
              ErrorMessageCodeEnum.INTERNAL_SERVER_ERROR.getCode(),
              new Date().toString(),
              null));
    }
  }

  @Override
  public List<SalesOrderDto> listSalesOrders(
      String correlationId,
      String logKey,
      int page,
      int size,
      String status,
      Long warehouseId,
      String search)
      throws GeneralStatusCodeErrorException {
    try {
      ActivityLog.logInfo(correlationId, logKey, SERVICE_IMPL, INIT_LOG);
      List<SalesOrderDto> orders =
          salesOrderRepository.findAll(
              correlationId, logKey, status, warehouseId, search, page, size);

      for (SalesOrderDto so : orders) {
        List<SalesOrderItemDto> items =
            salesOrderRepository.findItemsBySoId(correlationId, logKey, so.getId());
        so.setItems(items);
        so.setItemsCount(items.size());
        so.setTotalOrderedQty(items.stream().mapToInt(SalesOrderItemDto::getOrderedQty).sum());
        so.setTotalReservedQty(items.stream().mapToInt(SalesOrderItemDto::getReservedQty).sum());
        so.setTotalShippedQty(items.stream().mapToInt(SalesOrderItemDto::getShippedQty).sum());
      }

      return orders;
    } catch (Exception e) {
      ActivityLog.logError(correlationId, logKey, SERVICE_IMPL, EXCEPTION_LOG, e.getMessage());
      throw new GeneralStatusCodeErrorException(
          new ErrorMessage(
              "Failed to list sales orders: " + e.getMessage(),
              "SO List Error",
              HttpStatus.INTERNAL_SERVER_ERROR,
              HttpStatusCodeEnum.INTERNAL_SERVER_ERROR.getValue(),
              ErrorMessageCodeEnum.INTERNAL_SERVER_ERROR.getCode(),
              new Date().toString(),
              null));
    }
  }

  @Override
  public long countSalesOrders(
      String correlationId, String logKey, String status, Long warehouseId, String search)
      throws GeneralStatusCodeErrorException {
    try {
      ActivityLog.logInfo(correlationId, logKey, SERVICE_IMPL, INIT_LOG);
      return salesOrderRepository.countAll(correlationId, logKey, status, warehouseId, search);
    } catch (Exception e) {
      ActivityLog.logError(correlationId, logKey, SERVICE_IMPL, EXCEPTION_LOG, e.getMessage());
      throw new GeneralStatusCodeErrorException(
          new ErrorMessage(
              "Failed to count sales orders: " + e.getMessage(),
              "SO Count Error",
              HttpStatus.INTERNAL_SERVER_ERROR,
              HttpStatusCodeEnum.INTERNAL_SERVER_ERROR.getValue(),
              ErrorMessageCodeEnum.INTERNAL_SERVER_ERROR.getCode(),
              new Date().toString(),
              null));
    }
  }

  @Override
  public List<SalesShipmentDto> getShipmentsByOrderId(
      String correlationId, String logKey, long orderId) throws GeneralStatusCodeErrorException {
    try {
      ActivityLog.logInfo(correlationId, logKey, SERVICE_IMPL, INIT_LOG);
      List<SalesShipmentDto> shipments =
          salesShipmentRepository.findShipmentsBySoId(correlationId, logKey, orderId);

      for (SalesShipmentDto shp : shipments) {
        List<SalesShipmentItemDto> items =
            salesShipmentRepository.findItemsByShipmentId(correlationId, logKey, shp.getId());
        shp.setItems(items);
      }

      return shipments;
    } catch (Exception e) {
      ActivityLog.logError(correlationId, logKey, SERVICE_IMPL, EXCEPTION_LOG, e.getMessage());
      throw new GeneralStatusCodeErrorException(
          new ErrorMessage(
              "Failed to get sales order shipments: " + e.getMessage(),
              "Shipments Fetch Error",
              HttpStatus.INTERNAL_SERVER_ERROR,
              HttpStatusCodeEnum.INTERNAL_SERVER_ERROR.getValue(),
              ErrorMessageCodeEnum.INTERNAL_SERVER_ERROR.getCode(),
              new Date().toString(),
              null));
    }
  }
}
