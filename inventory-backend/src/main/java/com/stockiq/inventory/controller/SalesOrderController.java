package com.stockiq.inventory.controller;

import com.stockiq.inventory.common.exception.GeneralStatusCodeErrorException;
import com.stockiq.inventory.dto.*;
import com.stockiq.inventory.service.SalesOrderService;
import jakarta.validation.Valid;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/orders/sales")
public class SalesOrderController {

  private final SalesOrderService salesOrderService;

  public SalesOrderController(SalesOrderService salesOrderService) {
    this.salesOrderService = salesOrderService;
  }

  @PostMapping
  public ResponseEntity<SalesOrderDto> createSalesOrder(
      @RequestHeader(value = "X-Correlation-Id", required = false) String correlationId,
      @Valid @RequestBody CreateSalesOrderRequest request)
      throws GeneralStatusCodeErrorException {
    String corrId = correlationId != null ? correlationId : UUID.randomUUID().toString();
    SalesOrderDto dto =
        salesOrderService.createSalesOrder(corrId, "create_sales_order", request);
    return ResponseEntity.status(HttpStatus.CREATED).body(dto);
  }

  @GetMapping
  public ResponseEntity<Map<String, Object>> listSalesOrders(
      @RequestHeader(value = "X-Correlation-Id", required = false) String correlationId,
      @RequestParam(required = false) String status,
      @RequestParam(required = false) Long warehouseId,
      @RequestParam(required = false) String search,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "20") int size)
      throws GeneralStatusCodeErrorException {
    String corrId = correlationId != null ? correlationId : UUID.randomUUID().toString();
    List<SalesOrderDto> content =
        salesOrderService.listSalesOrders(
            corrId, "list_sales_orders", page, size, status, warehouseId, search);
    long totalElements =
        salesOrderService.countSalesOrders(
            corrId, "count_sales_orders", status, warehouseId, search);

    Map<String, Object> response = new HashMap<>();
    response.put("content", content);
    response.put("page", page);
    response.put("size", size);
    response.put("totalElements", totalElements);
    response.put("totalPages", (int) Math.ceil((double) totalElements / (size > 0 ? size : 20)));

    return ResponseEntity.ok(response);
  }

  @GetMapping("/{id}")
  public ResponseEntity<SalesOrderDto> getSalesOrderById(
      @RequestHeader(value = "X-Correlation-Id", required = false) String correlationId,
      @PathVariable long id)
      throws GeneralStatusCodeErrorException {
    String corrId = correlationId != null ? correlationId : UUID.randomUUID().toString();
    SalesOrderDto dto =
        salesOrderService.getSalesOrderById(corrId, "get_sales_order", id);
    return ResponseEntity.ok(dto);
  }

  @PostMapping("/{id}/confirm")
  public ResponseEntity<SalesOrderDto> confirmSalesOrder(
      @RequestHeader(value = "X-Correlation-Id", required = false) String correlationId,
      @PathVariable long id)
      throws GeneralStatusCodeErrorException {
    String corrId = correlationId != null ? correlationId : UUID.randomUUID().toString();
    SalesOrderDto dto =
        salesOrderService.confirmSalesOrder(corrId, "confirm_sales_order", id);
    return ResponseEntity.ok(dto);
  }

  @PostMapping("/{id}/cancel")
  public ResponseEntity<SalesOrderDto> cancelSalesOrder(
      @RequestHeader(value = "X-Correlation-Id", required = false) String correlationId,
      @PathVariable long id,
      @RequestParam(required = false) String reason)
      throws GeneralStatusCodeErrorException {
    String corrId = correlationId != null ? correlationId : UUID.randomUUID().toString();
    SalesOrderDto dto =
        salesOrderService.cancelSalesOrder(corrId, "cancel_sales_order", id, reason);
    return ResponseEntity.ok(dto);
  }

  @PostMapping("/{id}/fulfill")
  public ResponseEntity<SalesShipmentDto> fulfillSalesOrder(
      @RequestHeader(value = "X-Correlation-Id", required = false) String correlationId,
      @PathVariable long id,
      @Valid @RequestBody FulfillSalesOrderRequest request)
      throws GeneralStatusCodeErrorException {
    String corrId = correlationId != null ? correlationId : UUID.randomUUID().toString();
    SalesShipmentDto dto =
        salesOrderService.fulfillSalesOrder(corrId, "fulfill_sales_order", id, request);
    return ResponseEntity.status(HttpStatus.CREATED).body(dto);
  }

  @GetMapping("/{id}/shipments")
  public ResponseEntity<List<SalesShipmentDto>> getShipmentsForSalesOrder(
      @RequestHeader(value = "X-Correlation-Id", required = false) String correlationId,
      @PathVariable long id)
      throws GeneralStatusCodeErrorException {
    String corrId = correlationId != null ? correlationId : UUID.randomUUID().toString();
    List<SalesShipmentDto> shipments =
        salesOrderService.getShipmentsByOrderId(corrId, "get_so_shipments", id);
    return ResponseEntity.ok(shipments);
  }

  @GetMapping("/atp")
  public ResponseEntity<AtpResponseDto> checkAtp(
      @RequestHeader(value = "X-Correlation-Id", required = false) String correlationId,
      @RequestParam long warehouseId,
      @RequestParam long productId)
      throws GeneralStatusCodeErrorException {
    String corrId = correlationId != null ? correlationId : UUID.randomUUID().toString();
    AtpResponseDto atp =
        salesOrderService.checkAtp(corrId, "check_atp", warehouseId, productId);
    return ResponseEntity.ok(atp);
  }
}
