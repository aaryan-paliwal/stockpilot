package com.stockiq.inventory.controller;

import com.stockiq.inventory.common.exception.GeneralStatusCodeErrorException;
import com.stockiq.inventory.dto.*;
import com.stockiq.inventory.service.PurchaseOrderService;
import jakarta.validation.Valid;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/orders/purchase")
public class PurchaseOrderController {

  private final PurchaseOrderService purchaseOrderService;

  public PurchaseOrderController(PurchaseOrderService purchaseOrderService) {
    this.purchaseOrderService = purchaseOrderService;
  }

  @PostMapping
  public ResponseEntity<PurchaseOrderDto> createPurchaseOrder(
      @RequestHeader(value = "X-Correlation-Id", required = false) String correlationId,
      @Valid @RequestBody CreatePurchaseOrderRequest request)
      throws GeneralStatusCodeErrorException {
    String corrId = correlationId != null ? correlationId : UUID.randomUUID().toString();
    PurchaseOrderDto dto =
        purchaseOrderService.createPurchaseOrder(corrId, "create_purchase_order", request);
    return ResponseEntity.status(HttpStatus.CREATED).body(dto);
  }

  @GetMapping
  public ResponseEntity<Map<String, Object>> listPurchaseOrders(
      @RequestHeader(value = "X-Correlation-Id", required = false) String correlationId,
      @RequestParam(required = false) String status,
      @RequestParam(required = false) Long supplierId,
      @RequestParam(required = false) Long warehouseId,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "20") int size)
      throws GeneralStatusCodeErrorException {
    String corrId = correlationId != null ? correlationId : UUID.randomUUID().toString();
    List<PurchaseOrderDto> content =
        purchaseOrderService.listPurchaseOrders(
            corrId, "list_purchase_orders", status, supplierId, warehouseId, page, size);
    long totalElements =
        purchaseOrderService.countPurchaseOrders(
            corrId, "count_purchase_orders", status, supplierId, warehouseId);

    Map<String, Object> response = new HashMap<>();
    response.put("content", content);
    response.put("page", page);
    response.put("size", size);
    response.put("totalElements", totalElements);
    response.put("totalPages", (int) Math.ceil((double) totalElements / size));

    return ResponseEntity.ok(response);
  }

  @GetMapping("/{id}")
  public ResponseEntity<PurchaseOrderDto> getPurchaseOrderById(
      @RequestHeader(value = "X-Correlation-Id", required = false) String correlationId,
      @PathVariable long id)
      throws GeneralStatusCodeErrorException {
    String corrId = correlationId != null ? correlationId : UUID.randomUUID().toString();
    PurchaseOrderDto dto =
        purchaseOrderService.getPurchaseOrderById(corrId, "get_purchase_order", id);
    return ResponseEntity.ok(dto);
  }

  @PostMapping("/{id}/issue")
  public ResponseEntity<PurchaseOrderDto> issuePurchaseOrder(
      @RequestHeader(value = "X-Correlation-Id", required = false) String correlationId,
      @PathVariable long id)
      throws GeneralStatusCodeErrorException {
    String corrId = correlationId != null ? correlationId : UUID.randomUUID().toString();
    PurchaseOrderDto dto =
        purchaseOrderService.issuePurchaseOrder(corrId, "issue_purchase_order", id);
    return ResponseEntity.ok(dto);
  }

  @PostMapping("/{id}/cancel")
  public ResponseEntity<PurchaseOrderDto> cancelPurchaseOrder(
      @RequestHeader(value = "X-Correlation-Id", required = false) String correlationId,
      @PathVariable long id,
      @RequestParam(required = false) String reason)
      throws GeneralStatusCodeErrorException {
    String corrId = correlationId != null ? correlationId : UUID.randomUUID().toString();
    PurchaseOrderDto dto =
        purchaseOrderService.cancelPurchaseOrder(corrId, "cancel_purchase_order", id, reason);
    return ResponseEntity.ok(dto);
  }

  @PostMapping("/{id}/receive")
  public ResponseEntity<GoodsReceiptDto> receiveGoods(
      @RequestHeader(value = "X-Correlation-Id", required = false) String correlationId,
      @PathVariable long id,
      @Valid @RequestBody ReceiveGoodsRequest request)
      throws GeneralStatusCodeErrorException {
    String corrId = correlationId != null ? correlationId : UUID.randomUUID().toString();
    GoodsReceiptDto dto =
        purchaseOrderService.receiveGoods(corrId, "receive_goods_receipt", id, request);
    return ResponseEntity.status(HttpStatus.CREATED).body(dto);
  }

  @GetMapping("/{id}/receipts")
  public ResponseEntity<List<GoodsReceiptDto>> getGoodsReceiptsForPo(
      @RequestHeader(value = "X-Correlation-Id", required = false) String correlationId,
      @PathVariable long id)
      throws GeneralStatusCodeErrorException {
    String corrId = correlationId != null ? correlationId : UUID.randomUUID().toString();
    List<GoodsReceiptDto> receipts =
        purchaseOrderService.getGoodsReceiptsForPo(corrId, "get_po_receipts", id);
    return ResponseEntity.ok(receipts);
  }
}
