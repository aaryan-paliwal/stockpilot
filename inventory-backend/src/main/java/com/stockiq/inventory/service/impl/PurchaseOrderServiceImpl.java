package com.stockiq.inventory.service.impl;

import com.stockiq.inventory.common.enums.ErrorMessageCodeEnum;
import com.stockiq.inventory.common.enums.HttpStatusCodeEnum;
import com.stockiq.inventory.common.enums.audit.AuditAction;
import com.stockiq.inventory.common.enums.audit.AuditEntityType;
import com.stockiq.inventory.common.enums.order.PurchaseOrderStatus;
import com.stockiq.inventory.common.exception.GeneralStatusCodeErrorException;
import com.stockiq.inventory.common.util.ActivityLog;
import com.stockiq.inventory.common.util.ErrorMessage;
import com.stockiq.inventory.common.util.SecurityUtils;
import com.stockiq.inventory.dto.*;
import com.stockiq.inventory.entity.*;
import com.stockiq.inventory.repository.*;
import com.stockiq.inventory.service.AuditTrailService;
import com.stockiq.inventory.service.PurchaseOrderService;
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
public class PurchaseOrderServiceImpl implements PurchaseOrderService {

  private static final String SERVICE_IMPL = "purchase_order_service_impl";
  private static final String INIT_LOG = "init_log";
  private static final String EXCEPTION_LOG = "exception_log";

  private final PurchaseOrderRepository purchaseOrderRepository;
  private final GoodsReceiptRepository goodsReceiptRepository;
  private final SupplierRepository supplierRepository;
  private final WarehouseRepository warehouseRepository;
  private final ProductRepository productRepository;
  private final WarehouseInventoryRepository warehouseInventoryRepository;
  private final ProductBatchRepository productBatchRepository;
  private final BatchInventoryRepository batchInventoryRepository;
  private final StockRepository stockRepository;
  private final AuditTrailService auditTrailService;

  public PurchaseOrderServiceImpl(
      PurchaseOrderRepository purchaseOrderRepository,
      GoodsReceiptRepository goodsReceiptRepository,
      SupplierRepository supplierRepository,
      WarehouseRepository warehouseRepository,
      ProductRepository productRepository,
      WarehouseInventoryRepository warehouseInventoryRepository,
      ProductBatchRepository productBatchRepository,
      BatchInventoryRepository batchInventoryRepository,
      StockRepository stockRepository,
      AuditTrailService auditTrailService) {
    this.purchaseOrderRepository = purchaseOrderRepository;
    this.goodsReceiptRepository = goodsReceiptRepository;
    this.supplierRepository = supplierRepository;
    this.warehouseRepository = warehouseRepository;
    this.productRepository = productRepository;
    this.warehouseInventoryRepository = warehouseInventoryRepository;
    this.productBatchRepository = productBatchRepository;
    this.batchInventoryRepository = batchInventoryRepository;
    this.stockRepository = stockRepository;
    this.auditTrailService = auditTrailService;
  }

  @Override
  public PurchaseOrderDto createPurchaseOrder(
      String correlationId, String logKey, CreatePurchaseOrderRequest request)
      throws GeneralStatusCodeErrorException {
    try {
      ActivityLog.logInfo(correlationId, logKey, SERVICE_IMPL, INIT_LOG);
      Long userId = SecurityUtils.requireAuthenticatedUserId();

      // 1. Validate Supplier
      Supplier supplier =
          supplierRepository
              .findById(correlationId, logKey, request.getSupplierId())
              .orElseThrow(
                  () ->
                      new GeneralStatusCodeErrorException(
                          new ErrorMessage(
                              "Supplier not found with ID: " + request.getSupplierId(),
                              "Supplier Not Found",
                              HttpStatus.NOT_FOUND,
                              HttpStatusCodeEnum.NOT_FOUND.getValue(),
                              ErrorMessageCodeEnum.DATA_NOT_FOUND.getCode(),
                              new Date().toString(),
                              null)));

      // 2. Validate Destination Warehouse
      Warehouse warehouse =
          warehouseRepository
              .findById(correlationId, logKey, request.getDestinationWarehouseId())
              .orElseThrow(
                  () ->
                      new GeneralStatusCodeErrorException(
                          new ErrorMessage(
                              "Destination warehouse not found with ID: "
                                  + request.getDestinationWarehouseId(),
                              "Warehouse Not Found",
                              HttpStatus.NOT_FOUND,
                              HttpStatusCodeEnum.NOT_FOUND.getValue(),
                              ErrorMessageCodeEnum.DATA_NOT_FOUND.getCode(),
                              new Date().toString(),
                              null)));

      if (!warehouse.isActive()) {
        throw new GeneralStatusCodeErrorException(
            new ErrorMessage(
                "Destination warehouse is currently inactive: " + warehouse.getName(),
                "Inactive Warehouse",
                HttpStatus.BAD_REQUEST,
                HttpStatusCodeEnum.BAD_REQUEST.getValue(),
                ErrorMessageCodeEnum.VALIDATION_ERROR.getCode(),
                new Date().toString(),
                null));
      }

      // 3. Generate PO Number
      String datePart = DateTimeFormatter.ofPattern("yyyyMMdd").format(LocalDateTime.now());
      String randPart = UUID.randomUUID().toString().substring(0, 4).toUpperCase();
      String poNumber = "PO-" + datePart + "-" + randPart;

      // 4. Calculate total amount and validate line items
      BigDecimal totalAmount = BigDecimal.ZERO;
      for (CreatePurchaseOrderRequest.ItemRequest item : request.getItems()) {
        // Ensure product exists
        productRepository
            .findById(correlationId, logKey, item.getProductId())
            .orElseThrow(
                () ->
                    new GeneralStatusCodeErrorException(
                        new ErrorMessage(
                            "Product not found with ID: " + item.getProductId(),
                            "Product Not Found",
                            HttpStatus.NOT_FOUND,
                            HttpStatusCodeEnum.NOT_FOUND.getValue(),
                            ErrorMessageCodeEnum.DATA_NOT_FOUND.getCode(),
                            new Date().toString(),
                            null)));

        BigDecimal lineTotal =
            item.getUnitCost().multiply(BigDecimal.valueOf(item.getOrderedQty()));
        totalAmount = totalAmount.add(lineTotal);
      }

      // 5. Persist Purchase Order Header
      PurchaseOrder po =
          PurchaseOrder.builder()
              .userId(userId)
              .poNumber(poNumber)
              .supplierId(supplier.getId())
              .destinationWarehouseId(warehouse.getId())
              .status(PurchaseOrderStatus.DRAFT.name())
              .totalAmount(totalAmount)
              .expectedDeliveryDate(request.getExpectedDeliveryDate())
              .notes(request.getNotes())
              .createdBy(String.valueOf(userId))
              .build();

      long poId = purchaseOrderRepository.save(correlationId, logKey, po);

      // 6. Persist Line Items
      List<PurchaseOrderItemDto> savedItemDtos = new ArrayList<>();
      for (CreatePurchaseOrderRequest.ItemRequest itemReq : request.getItems()) {
        BigDecimal lineTotal =
            itemReq.getUnitCost().multiply(BigDecimal.valueOf(itemReq.getOrderedQty()));
        PurchaseOrderItem item =
            PurchaseOrderItem.builder()
                .purchaseOrderId(poId)
                .userId(userId)
                .productId(itemReq.getProductId())
                .orderedQty(itemReq.getOrderedQty())
                .receivedQty(0)
                .unitCost(itemReq.getUnitCost())
                .totalCost(lineTotal)
                .build();

        long itemId = purchaseOrderRepository.saveItem(correlationId, logKey, item);

        ProductDto prod = productRepository.findById(correlationId, logKey, itemReq.getProductId()).orElseThrow();
        savedItemDtos.add(
            PurchaseOrderItemDto.builder()
                .id(itemId)
                .purchaseOrderId(poId)
                .productId(itemReq.getProductId())
                .productName(prod.getName())
                .productSku(prod.getSku())
                .productUom(prod.getUom())
                .orderedQty(itemReq.getOrderedQty())
                .receivedQty(0)
                .unitCost(itemReq.getUnitCost())
                .totalCost(lineTotal)
                .build());
      }

      auditTrailService.record(
          correlationId,
          logKey,
          AuditAction.CREATE,
          AuditEntityType.STOCK,
          poId,
          poNumber,
          null,
          "Created draft Purchase Order " + poNumber + " for supplier " + supplier.getName());

      return PurchaseOrderDto.builder()
          .id(poId)
          .poNumber(poNumber)
          .supplierId(supplier.getId())
          .supplierName(supplier.getName())
          .destinationWarehouseId(warehouse.getId())
          .destinationWarehouseCode(warehouse.getCode())
          .destinationWarehouseName(warehouse.getName())
          .status(PurchaseOrderStatus.DRAFT.name())
          .totalAmount(totalAmount)
          .expectedDeliveryDate(request.getExpectedDeliveryDate())
          .notes(request.getNotes())
          .createdBy(String.valueOf(userId))
          .items(savedItemDtos)
          .build();

    } catch (GeneralStatusCodeErrorException e) {
      throw e;
    } catch (Exception e) {
      ActivityLog.logError(correlationId, logKey, SERVICE_IMPL, EXCEPTION_LOG, e.getMessage());
      throw new GeneralStatusCodeErrorException(
          new ErrorMessage(
              "Failed to create purchase order: " + e.getMessage(),
              "PO Creation Failed",
              HttpStatus.INTERNAL_SERVER_ERROR,
              HttpStatusCodeEnum.INTERNAL_SERVER_ERROR.getValue(),
              ErrorMessageCodeEnum.INTERNAL_SERVER_ERROR.getCode(),
              new Date().toString(),
              null));
    }
  }

  @Override
  public PurchaseOrderDto getPurchaseOrderById(String correlationId, String logKey, long id)
      throws GeneralStatusCodeErrorException {
    try {
      ActivityLog.logInfo(correlationId, logKey, SERVICE_IMPL, INIT_LOG);
      PurchaseOrderDto dto =
          purchaseOrderRepository
              .findDtoById(correlationId, logKey, id)
              .orElseThrow(
                  () ->
                      new GeneralStatusCodeErrorException(
                          new ErrorMessage(
                              "Purchase order not found with ID: " + id,
                              "PO Not Found",
                              HttpStatus.NOT_FOUND,
                              HttpStatusCodeEnum.NOT_FOUND.getValue(),
                              ErrorMessageCodeEnum.DATA_NOT_FOUND.getCode(),
                              new Date().toString(),
                              null)));

      List<PurchaseOrderItemDto> items =
          purchaseOrderRepository.findItemsByPoId(correlationId, logKey, id);
      dto.setItems(items);
      return dto;
    } catch (GeneralStatusCodeErrorException e) {
      throw e;
    } catch (Exception e) {
      ActivityLog.logError(correlationId, logKey, SERVICE_IMPL, EXCEPTION_LOG, e.getMessage());
      throw new GeneralStatusCodeErrorException(
          new ErrorMessage(
              "Failed to retrieve purchase order: " + e.getMessage(),
              "PO Retrieval Error",
              HttpStatus.INTERNAL_SERVER_ERROR,
              HttpStatusCodeEnum.INTERNAL_SERVER_ERROR.getValue(),
              ErrorMessageCodeEnum.INTERNAL_SERVER_ERROR.getCode(),
              new Date().toString(),
              null));
    }
  }

  @Override
  public List<PurchaseOrderDto> listPurchaseOrders(
      String correlationId,
      String logKey,
      String status,
      Long supplierId,
      Long warehouseId,
      int page,
      int size)
      throws GeneralStatusCodeErrorException {
    try {
      ActivityLog.logInfo(correlationId, logKey, SERVICE_IMPL, INIT_LOG);
      return purchaseOrderRepository.findAll(
          correlationId, logKey, status, supplierId, warehouseId, page, size);
    } catch (Exception e) {
      ActivityLog.logError(correlationId, logKey, SERVICE_IMPL, EXCEPTION_LOG, e.getMessage());
      throw new GeneralStatusCodeErrorException(
          new ErrorMessage(
              "Failed to list purchase orders: " + e.getMessage(),
              "PO List Error",
              HttpStatus.INTERNAL_SERVER_ERROR,
              HttpStatusCodeEnum.INTERNAL_SERVER_ERROR.getValue(),
              ErrorMessageCodeEnum.INTERNAL_SERVER_ERROR.getCode(),
              new Date().toString(),
              null));
    }
  }

  @Override
  public long countPurchaseOrders(
      String correlationId, String logKey, String status, Long supplierId, Long warehouseId)
      throws GeneralStatusCodeErrorException {
    try {
      ActivityLog.logInfo(correlationId, logKey, SERVICE_IMPL, INIT_LOG);
      return purchaseOrderRepository.countAll(
          correlationId, logKey, status, supplierId, warehouseId);
    } catch (Exception e) {
      ActivityLog.logError(correlationId, logKey, SERVICE_IMPL, EXCEPTION_LOG, e.getMessage());
      throw new GeneralStatusCodeErrorException(
          new ErrorMessage(
              "Failed to count purchase orders: " + e.getMessage(),
              "PO Count Error",
              HttpStatus.INTERNAL_SERVER_ERROR,
              HttpStatusCodeEnum.INTERNAL_SERVER_ERROR.getValue(),
              ErrorMessageCodeEnum.INTERNAL_SERVER_ERROR.getCode(),
              new Date().toString(),
              null));
    }
  }

  @Override
  public PurchaseOrderDto issuePurchaseOrder(String correlationId, String logKey, long id)
      throws GeneralStatusCodeErrorException {
    try {
      ActivityLog.logInfo(correlationId, logKey, SERVICE_IMPL, INIT_LOG);
      PurchaseOrder po =
          purchaseOrderRepository
              .findByIdForUpdate(correlationId, logKey, id)
              .orElseThrow(
                  () ->
                      new GeneralStatusCodeErrorException(
                          new ErrorMessage(
                              "Purchase order not found with ID: " + id,
                              "PO Not Found",
                              HttpStatus.NOT_FOUND,
                              HttpStatusCodeEnum.NOT_FOUND.getValue(),
                              ErrorMessageCodeEnum.DATA_NOT_FOUND.getCode(),
                              new Date().toString(),
                              null)));

      if (!PurchaseOrderStatus.DRAFT.name().equalsIgnoreCase(po.getStatus())) {
        throw new GeneralStatusCodeErrorException(
            new ErrorMessage(
                "Cannot issue purchase order in status: " + po.getStatus(),
                "Invalid PO Status",
                HttpStatus.BAD_REQUEST,
                HttpStatusCodeEnum.BAD_REQUEST.getValue(),
                ErrorMessageCodeEnum.VALIDATION_ERROR.getCode(),
                new Date().toString(),
                null));
      }

      po.setStatus(PurchaseOrderStatus.ISSUED.name());
      po.setIssuedAt(Timestamp.valueOf(LocalDateTime.now()));
      purchaseOrderRepository.update(correlationId, logKey, po);

      auditTrailService.record(
          correlationId,
          logKey,
          AuditAction.UPDATE,
          AuditEntityType.STOCK,
          po.getId(),
          po.getPoNumber(),
          "DRAFT",
          "ISSUED");

      return getPurchaseOrderById(correlationId, logKey, id);
    } catch (GeneralStatusCodeErrorException e) {
      throw e;
    } catch (Exception e) {
      ActivityLog.logError(correlationId, logKey, SERVICE_IMPL, EXCEPTION_LOG, e.getMessage());
      throw new GeneralStatusCodeErrorException(
          new ErrorMessage(
              "Failed to issue purchase order: " + e.getMessage(),
              "PO Issue Error",
              HttpStatus.INTERNAL_SERVER_ERROR,
              HttpStatusCodeEnum.INTERNAL_SERVER_ERROR.getValue(),
              ErrorMessageCodeEnum.INTERNAL_SERVER_ERROR.getCode(),
              new Date().toString(),
              null));
    }
  }

  @Override
  public PurchaseOrderDto cancelPurchaseOrder(
      String correlationId, String logKey, long id, String reason)
      throws GeneralStatusCodeErrorException {
    try {
      ActivityLog.logInfo(correlationId, logKey, SERVICE_IMPL, INIT_LOG);
      PurchaseOrder po =
          purchaseOrderRepository
              .findByIdForUpdate(correlationId, logKey, id)
              .orElseThrow(
                  () ->
                      new GeneralStatusCodeErrorException(
                          new ErrorMessage(
                              "Purchase order not found with ID: " + id,
                              "PO Not Found",
                              HttpStatus.NOT_FOUND,
                              HttpStatusCodeEnum.NOT_FOUND.getValue(),
                              ErrorMessageCodeEnum.DATA_NOT_FOUND.getCode(),
                              new Date().toString(),
                              null)));

      if (PurchaseOrderStatus.RECEIVED.name().equalsIgnoreCase(po.getStatus())
          || PurchaseOrderStatus.CANCELLED.name().equalsIgnoreCase(po.getStatus())) {
        throw new GeneralStatusCodeErrorException(
            new ErrorMessage(
                "Cannot cancel purchase order in status: " + po.getStatus(),
                "Invalid PO Cancellation",
                HttpStatus.BAD_REQUEST,
                HttpStatusCodeEnum.BAD_REQUEST.getValue(),
                ErrorMessageCodeEnum.VALIDATION_ERROR.getCode(),
                new Date().toString(),
                null));
      }

      po.setStatus(PurchaseOrderStatus.CANCELLED.name());
      if (reason != null && !reason.trim().isEmpty()) {
        String existingNotes = po.getNotes() != null ? po.getNotes() + " | " : "";
        po.setNotes(existingNotes + "Cancellation reason: " + reason.trim());
      }
      purchaseOrderRepository.update(correlationId, logKey, po);

      auditTrailService.record(
          correlationId,
          logKey,
          AuditAction.UPDATE,
          AuditEntityType.STOCK,
          po.getId(),
          po.getPoNumber(),
          po.getStatus(),
          "CANCELLED");

      return getPurchaseOrderById(correlationId, logKey, id);
    } catch (GeneralStatusCodeErrorException e) {
      throw e;
    } catch (Exception e) {
      ActivityLog.logError(correlationId, logKey, SERVICE_IMPL, EXCEPTION_LOG, e.getMessage());
      throw new GeneralStatusCodeErrorException(
          new ErrorMessage(
              "Failed to cancel purchase order: " + e.getMessage(),
              "PO Cancellation Error",
              HttpStatus.INTERNAL_SERVER_ERROR,
              HttpStatusCodeEnum.INTERNAL_SERVER_ERROR.getValue(),
              ErrorMessageCodeEnum.INTERNAL_SERVER_ERROR.getCode(),
              new Date().toString(),
              null));
    }
  }

  @Override
  public GoodsReceiptDto receiveGoods(
      String correlationId, String logKey, long poId, ReceiveGoodsRequest request)
      throws GeneralStatusCodeErrorException {
    try {
      ActivityLog.logInfo(correlationId, logKey, SERVICE_IMPL, INIT_LOG);
      Long userId = SecurityUtils.requireAuthenticatedUserId();
      String userIdentifier = String.valueOf(userId);

      // 1. Lock Purchase Order Header
      PurchaseOrder po =
          purchaseOrderRepository
              .findByIdForUpdate(correlationId, logKey, poId)
              .orElseThrow(
                  () ->
                      new GeneralStatusCodeErrorException(
                          new ErrorMessage(
                              "Purchase order not found with ID: " + poId,
                              "PO Not Found",
                              HttpStatus.NOT_FOUND,
                              HttpStatusCodeEnum.NOT_FOUND.getValue(),
                              ErrorMessageCodeEnum.DATA_NOT_FOUND.getCode(),
                              new Date().toString(),
                              null)));

      if (!PurchaseOrderStatus.ISSUED.name().equalsIgnoreCase(po.getStatus())
          && !PurchaseOrderStatus.PARTIALLY_RECEIVED.name().equalsIgnoreCase(po.getStatus())) {
        throw new GeneralStatusCodeErrorException(
            new ErrorMessage(
                "Cannot receive goods for purchase order with status: " + po.getStatus(),
                "Invalid PO Status for Receiving",
                HttpStatus.BAD_REQUEST,
                HttpStatusCodeEnum.BAD_REQUEST.getValue(),
                ErrorMessageCodeEnum.STOCK_UPDATE_FAILED.getCode(),
                new Date().toString(),
                null));
      }

      // 2. Generate GRN number
      String datePart = DateTimeFormatter.ofPattern("yyyyMMdd").format(LocalDateTime.now());
      String randPart = UUID.randomUUID().toString().substring(0, 4).toUpperCase();
      String grnNumber = "GRN-" + datePart + "-" + randPart;

      // 3. Insert Goods Receipt Record
      GoodsReceipt receipt =
          GoodsReceipt.builder()
              .userId(userId)
              .purchaseOrderId(po.getId())
              .grnNumber(grnNumber)
              .warehouseId(po.getDestinationWarehouseId())
              .receivedBy(userIdentifier)
              .notes(request.getNotes())
              .build();

      long receiptId = goodsReceiptRepository.saveReceipt(correlationId, logKey, receipt);
      List<GoodsReceiptItemDto> receiptItemDtos = new ArrayList<>();

      // 4. Process each received line item
      for (ReceiveGoodsRequest.ReceiveItemRequest itemReq : request.getItems()) {
        PurchaseOrderItem item =
            purchaseOrderRepository
                .findItemByIdForUpdate(correlationId, logKey, itemReq.getPurchaseOrderItemId())
                .orElseThrow(
                    () ->
                        new GeneralStatusCodeErrorException(
                            new ErrorMessage(
                                "PO Line item not found with ID: "
                                    + itemReq.getPurchaseOrderItemId(),
                                "Line Item Not Found",
                                HttpStatus.NOT_FOUND,
                                HttpStatusCodeEnum.NOT_FOUND.getValue(),
                                ErrorMessageCodeEnum.DATA_NOT_FOUND.getCode(),
                                new Date().toString(),
                                null)));

        if (item.getPurchaseOrderId() != po.getId()) {
          throw new GeneralStatusCodeErrorException(
              new ErrorMessage(
                  "Line item "
                      + item.getId()
                      + " does not belong to purchase order "
                      + po.getId(),
                  "Mismatched Line Item",
                  HttpStatus.BAD_REQUEST,
                  HttpStatusCodeEnum.BAD_REQUEST.getValue(),
                  ErrorMessageCodeEnum.VALIDATION_ERROR.getCode(),
                  new Date().toString(),
                  null));
        }

        int remainingQty = item.getOrderedQty() - item.getReceivedQty();
        if (itemReq.getQtyReceived() > remainingQty) {
          throw new GeneralStatusCodeErrorException(
              new ErrorMessage(
                  "Received quantity ("
                      + itemReq.getQtyReceived()
                      + ") exceeds remaining ordered quantity ("
                      + remainingQty
                      + ") for product ID "
                      + item.getProductId(),
                  "Over-Receipt Disallowed",
                  HttpStatus.BAD_REQUEST,
                  HttpStatusCodeEnum.BAD_REQUEST.getValue(),
                  ErrorMessageCodeEnum.STOCK_UPDATE_FAILED.getCode(),
                  new Date().toString(),
                  null));
        }

        // Handle Lot/Batch creation if batch number specified
        Long batchId = null;
        if (itemReq.getBatchNumber() != null && !itemReq.getBatchNumber().trim().isEmpty()) {
          String cleanBatchNum = itemReq.getBatchNumber().trim().toUpperCase();
          Optional<ProductBatch> existingBatch =
              productBatchRepository.findByProductAndBatchNumber(
                  correlationId, logKey, item.getProductId(), cleanBatchNum);

          if (existingBatch.isPresent()) {
            batchId = existingBatch.get().getId();
          } else {
            ProductBatch newBatch =
                ProductBatch.builder()
                    .userId(userId)
                    .productId(item.getProductId())
                    .batchNumber(cleanBatchNum)
                    .mfgDate(
                        itemReq.getMfgDate() != null
                            ? java.sql.Date.valueOf(itemReq.getMfgDate())
                            : null)
                    .expiryDate(
                        itemReq.getExpiryDate() != null
                            ? java.sql.Date.valueOf(itemReq.getExpiryDate())
                            : null)
                    .costPrice(item.getUnitCost())
                    .status("ACTIVE")
                    .build();
            batchId = productBatchRepository.save(correlationId, logKey, newBatch);
          }

          // Update batch inventory
          Optional<BatchInventory> batchInv =
              batchInventoryRepository.findByBatchAndWarehouseForUpdate(
                  correlationId, logKey, batchId, po.getDestinationWarehouseId());
          if (batchInv.isPresent()) {
            int newBatchQty = batchInv.get().getQty() + itemReq.getQtyReceived();
            batchInventoryRepository.updateQty(
                correlationId, logKey, batchId, po.getDestinationWarehouseId(), newBatchQty);
          } else {
            BatchInventory newBi =
                BatchInventory.builder()
                    .userId(userId)
                    .batchId(batchId)
                    .warehouseId(po.getDestinationWarehouseId())
                    .productId(item.getProductId())
                    .qty(itemReq.getQtyReceived())
                    .build();
            batchInventoryRepository.save(correlationId, logKey, newBi);
          }
        }

        // Save Goods Receipt Item
        GoodsReceiptItem grItem =
            GoodsReceiptItem.builder()
                .goodsReceiptId(receiptId)
                .purchaseOrderItemId(item.getId())
                .productId(item.getProductId())
                .batchId(batchId)
                .qtyReceived(itemReq.getQtyReceived())
                .build();
        long grItemId = goodsReceiptRepository.saveReceiptItem(correlationId, logKey, grItem);

        // Update line item received quantity
        item.setReceivedQty(item.getReceivedQty() + itemReq.getQtyReceived());
        purchaseOrderRepository.updateItem(correlationId, logKey, item);

        // Update Warehouse Inventory Balance
        Optional<WarehouseInventory> whInv =
            warehouseInventoryRepository.findByWarehouseAndProductForUpdate(
                correlationId, logKey, po.getDestinationWarehouseId(), item.getProductId());
        if (whInv.isPresent()) {
          int newWhQty = whInv.get().getQty() + itemReq.getQtyReceived();
          warehouseInventoryRepository.updateQty(
              correlationId, logKey, po.getDestinationWarehouseId(), item.getProductId(), newWhQty);
        } else {
          WarehouseInventory newWhInv =
              WarehouseInventory.builder()
                  .userId(userId)
                  .warehouseId(po.getDestinationWarehouseId())
                  .productId(item.getProductId())
                  .qty(itemReq.getQtyReceived())
                  .build();
          warehouseInventoryRepository.save(correlationId, logKey, newWhInv);
        }

        // Lock & update Product master total quantity
        Product product =
            productRepository
                .findByIdForUpdate(correlationId, logKey, item.getProductId())
                .orElseThrow();
        int prevProductQty = product.getQty();
        int newProductQty = prevProductQty + itemReq.getQtyReceived();
        product.setQty(newProductQty);
        productRepository.update(correlationId, logKey, product);

        // Record Immutable Stock Ledger Transaction
        Stock stockMovement =
            Stock.builder()
                .userId(userId)
                .warehouseId(po.getDestinationWarehouseId())
                .batchId(batchId)
                .type(1)
                .typeName("STOCK_IN")
                .productId(item.getProductId())
                .qty(itemReq.getQtyReceived())
                .previousQty(prevProductQty)
                .resultingQty(newProductQty)
                .reasonReference("GRN Intake: " + grnNumber + " (PO: " + po.getPoNumber() + ")")
                .createdBy(userIdentifier)
                .build();
        stockRepository.save(correlationId, logKey, stockMovement);

        ProductDto prodDto = productRepository.findById(correlationId, logKey, item.getProductId()).orElseThrow();
        receiptItemDtos.add(
            GoodsReceiptItemDto.builder()
                .id(grItemId)
                .goodsReceiptId(receiptId)
                .purchaseOrderItemId(item.getId())
                .productId(item.getProductId())
                .productName(prodDto.getName())
                .productSku(prodDto.getSku())
                .batchId(batchId)
                .batchNumber(itemReq.getBatchNumber())
                .qtyReceived(itemReq.getQtyReceived())
                .build());
      }

      // 5. Check if PO is now fully received or partially received
      List<PurchaseOrderItemDto> allPoItems =
          purchaseOrderRepository.findItemsByPoId(correlationId, logKey, po.getId());
      boolean allFullyReceived = true;
      for (PurchaseOrderItemDto pItem : allPoItems) {
        if (pItem.getReceivedQty() < pItem.getOrderedQty()) {
          allFullyReceived = false;
          break;
        }
      }

      if (allFullyReceived) {
        po.setStatus(PurchaseOrderStatus.RECEIVED.name());
        po.setCompletedAt(Timestamp.valueOf(LocalDateTime.now()));
      } else {
        po.setStatus(PurchaseOrderStatus.PARTIALLY_RECEIVED.name());
      }
      purchaseOrderRepository.update(correlationId, logKey, po);

      Warehouse wh = warehouseRepository.findById(correlationId, logKey, po.getDestinationWarehouseId()).orElseThrow();

      auditTrailService.record(
          correlationId,
          logKey,
          AuditAction.STOCK_IN,
          AuditEntityType.STOCK,
          po.getId(),
          po.getPoNumber(),
          null,
          "Goods received for PO "
              + po.getPoNumber()
              + " via "
              + grnNumber
              + " at facility "
              + wh.getName());

      return GoodsReceiptDto.builder()
          .id(receiptId)
          .purchaseOrderId(po.getId())
          .poNumber(po.getPoNumber())
          .grnNumber(grnNumber)
          .warehouseId(wh.getId())
          .warehouseCode(wh.getCode())
          .warehouseName(wh.getName())
          .receivedBy(userIdentifier)
          .notes(request.getNotes())
          .receivedAt(Timestamp.valueOf(LocalDateTime.now()))
          .items(receiptItemDtos)
          .build();

    } catch (GeneralStatusCodeErrorException e) {
      throw e;
    } catch (Exception e) {
      ActivityLog.logError(correlationId, logKey, SERVICE_IMPL, EXCEPTION_LOG, e.getMessage());
      throw new GeneralStatusCodeErrorException(
          new ErrorMessage(
              "Failed to process goods receipt: " + e.getMessage(),
              "Goods Receiving Error",
              HttpStatus.INTERNAL_SERVER_ERROR,
              HttpStatusCodeEnum.INTERNAL_SERVER_ERROR.getValue(),
              ErrorMessageCodeEnum.INTERNAL_SERVER_ERROR.getCode(),
              new Date().toString(),
              null));
    }
  }

  @Override
  public List<GoodsReceiptDto> getGoodsReceiptsForPo(
      String correlationId, String logKey, long poId) throws GeneralStatusCodeErrorException {
    try {
      ActivityLog.logInfo(correlationId, logKey, SERVICE_IMPL, INIT_LOG);
      List<GoodsReceiptDto> receipts =
          goodsReceiptRepository.findReceiptsByPoId(correlationId, logKey, poId);
      for (GoodsReceiptDto r : receipts) {
        List<GoodsReceiptItemDto> items =
            goodsReceiptRepository.findItemsByReceiptId(correlationId, logKey, r.getId());
        r.setItems(items);
      }
      return receipts;
    } catch (Exception e) {
      ActivityLog.logError(correlationId, logKey, SERVICE_IMPL, EXCEPTION_LOG, e.getMessage());
      throw new GeneralStatusCodeErrorException(
          new ErrorMessage(
              "Failed to get goods receipts for PO: " + e.getMessage(),
              "GRN Retrieval Error",
              HttpStatus.INTERNAL_SERVER_ERROR,
              HttpStatusCodeEnum.INTERNAL_SERVER_ERROR.getValue(),
              ErrorMessageCodeEnum.INTERNAL_SERVER_ERROR.getCode(),
              new Date().toString(),
              null));
    }
  }
}
