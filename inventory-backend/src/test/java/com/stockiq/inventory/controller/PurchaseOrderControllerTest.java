package com.stockiq.inventory.controller;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.stockiq.inventory.common.enums.order.PurchaseOrderStatus;
import com.stockiq.inventory.dto.*;
import com.stockiq.inventory.service.PurchaseOrderService;
import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

@ExtendWith(MockitoExtension.class)
@DisplayName("PurchaseOrderController Unit Tests")
class PurchaseOrderControllerTest {

  @Mock private PurchaseOrderService purchaseOrderService;

  @InjectMocks private PurchaseOrderController purchaseOrderController;

  private PurchaseOrderDto samplePoDto;

  @BeforeEach
  void setUp() {
    samplePoDto =
        PurchaseOrderDto.builder()
            .id(100L)
            .poNumber("PO-20261130-TEST")
            .supplierId(1L)
            .supplierName("Acme Global Supplies")
            .destinationWarehouseId(10L)
            .destinationWarehouseCode("WH-MAIN")
            .destinationWarehouseName("Primary Distribution Center")
            .status(PurchaseOrderStatus.DRAFT.name())
            .totalAmount(new BigDecimal("5000.00"))
            .expectedDeliveryDate(LocalDate.now().plusDays(7))
            .notes("Urgent restock of high-velocity SKUs")
            .createdBy("1")
            .createdAt(Timestamp.valueOf(LocalDateTime.now()))
            .items(
                List.of(
                    PurchaseOrderItemDto.builder()
                        .id(1L)
                        .purchaseOrderId(100L)
                        .productId(50L)
                        .productName("Industrial Sensor X1")
                        .productSku("SKU-IND-X1")
                        .productUom("PCS")
                        .orderedQty(100)
                        .receivedQty(0)
                        .unitCost(new BigDecimal("50.00"))
                        .totalCost(new BigDecimal("5000.00"))
                        .build()))
            .build();
  }

  @Test
  @DisplayName("Should create draft purchase order successfully with 201 Created")
  void testCreatePurchaseOrder_Success() throws Exception {
    CreatePurchaseOrderRequest req =
        CreatePurchaseOrderRequest.builder()
            .supplierId(1L)
            .destinationWarehouseId(10L)
            .expectedDeliveryDate(LocalDate.now().plusDays(7))
            .notes("Urgent restock")
            .items(
                List.of(
                    CreatePurchaseOrderRequest.ItemRequest.builder()
                        .productId(50L)
                        .orderedQty(100)
                        .unitCost(new BigDecimal("50.00"))
                        .build()))
            .build();

    when(purchaseOrderService.createPurchaseOrder(anyString(), anyString(), any(CreatePurchaseOrderRequest.class)))
        .thenReturn(samplePoDto);

    ResponseEntity<PurchaseOrderDto> response =
        purchaseOrderController.createPurchaseOrder("corr-123", req);

    assertNotNull(response);
    assertEquals(HttpStatus.CREATED, response.getStatusCode());
    assertNotNull(response.getBody());
    assertEquals("PO-20261130-TEST", response.getBody().getPoNumber());
    assertEquals(1, response.getBody().getItems().size());
  }

  @Test
  @DisplayName("Should retrieve purchase order by ID with 200 OK")
  void testGetPurchaseOrderById_Success() throws Exception {
    when(purchaseOrderService.getPurchaseOrderById(anyString(), anyString(), eq(100L)))
        .thenReturn(samplePoDto);

    ResponseEntity<PurchaseOrderDto> response =
        purchaseOrderController.getPurchaseOrderById("corr-123", 100L);

    assertNotNull(response);
    assertEquals(HttpStatus.OK, response.getStatusCode());
    assertEquals(100L, response.getBody().getId());
    assertEquals("DRAFT", response.getBody().getStatus());
  }

  @Test
  @DisplayName("Should list purchase orders with pagination metadata")
  void testListPurchaseOrders_Success() throws Exception {
    when(purchaseOrderService.listPurchaseOrders(
            anyString(), anyString(), isNull(), isNull(), isNull(), eq(0), eq(20)))
        .thenReturn(List.of(samplePoDto));
    when(purchaseOrderService.countPurchaseOrders(
            anyString(), anyString(), isNull(), isNull(), isNull()))
        .thenReturn(1L);

    ResponseEntity<Map<String, Object>> response =
        purchaseOrderController.listPurchaseOrders("corr-123", null, null, null, 0, 20);

    assertNotNull(response);
    assertEquals(HttpStatus.OK, response.getStatusCode());
    Map<String, Object> body = response.getBody();
    assertNotNull(body);
    assertEquals(1L, body.get("totalElements"));
    assertEquals(1, body.get("totalPages"));
  }

  @Test
  @DisplayName("Should transition purchase order to ISSUED with 200 OK")
  void testIssuePurchaseOrder_Success() throws Exception {
    samplePoDto.setStatus(PurchaseOrderStatus.ISSUED.name());
    samplePoDto.setIssuedAt(Timestamp.valueOf(LocalDateTime.now()));

    when(purchaseOrderService.issuePurchaseOrder(anyString(), anyString(), eq(100L)))
        .thenReturn(samplePoDto);

    ResponseEntity<PurchaseOrderDto> response =
        purchaseOrderController.issuePurchaseOrder("corr-123", 100L);

    assertNotNull(response);
    assertEquals(HttpStatus.OK, response.getStatusCode());
    assertEquals("ISSUED", response.getBody().getStatus());
  }

  @Test
  @DisplayName("Should cancel purchase order with 200 OK")
  void testCancelPurchaseOrder_Success() throws Exception {
    samplePoDto.setStatus(PurchaseOrderStatus.CANCELLED.name());

    when(purchaseOrderService.cancelPurchaseOrder(anyString(), anyString(), eq(100L), any()))
        .thenReturn(samplePoDto);

    ResponseEntity<PurchaseOrderDto> response =
        purchaseOrderController.cancelPurchaseOrder("corr-123", 100L, "Supplier out of raw materials");

    assertNotNull(response);
    assertEquals(HttpStatus.OK, response.getStatusCode());
    assertEquals("CANCELLED", response.getBody().getStatus());
  }

  @Test
  @DisplayName("Should receive goods at warehouse dock with 201 Created and GRN generation")
  void testReceiveGoods_Success() throws Exception {
    ReceiveGoodsRequest req =
        ReceiveGoodsRequest.builder()
            .notes("Dock 4 Intake - All packages inspected")
            .items(
                List.of(
                    ReceiveGoodsRequest.ReceiveItemRequest.builder()
                        .purchaseOrderItemId(1L)
                        .qtyReceived(100)
                        .batchNumber("BATCH-2026-X1")
                        .expiryDate(LocalDate.now().plusMonths(12))
                        .build()))
            .build();

    GoodsReceiptDto receiptDto =
        GoodsReceiptDto.builder()
            .id(500L)
            .purchaseOrderId(100L)
            .poNumber("PO-20261130-TEST")
            .grnNumber("GRN-20261130-ABCD")
            .warehouseId(10L)
            .warehouseCode("WH-MAIN")
            .warehouseName("Primary Distribution Center")
            .receivedBy("1")
            .notes("Dock 4 Intake - All packages inspected")
            .receivedAt(Timestamp.valueOf(LocalDateTime.now()))
            .items(
                List.of(
                    GoodsReceiptItemDto.builder()
                        .id(10L)
                        .goodsReceiptId(500L)
                        .purchaseOrderItemId(1L)
                        .productId(50L)
                        .productName("Industrial Sensor X1")
                        .productSku("SKU-IND-X1")
                        .batchNumber("BATCH-2026-X1")
                        .qtyReceived(100)
                        .build()))
            .build();

    when(purchaseOrderService.receiveGoods(anyString(), anyString(), eq(100L), any(ReceiveGoodsRequest.class)))
        .thenReturn(receiptDto);

    ResponseEntity<GoodsReceiptDto> response =
        purchaseOrderController.receiveGoods("corr-123", 100L, req);

    assertNotNull(response);
    assertEquals(HttpStatus.CREATED, response.getStatusCode());
    assertNotNull(response.getBody());
    assertEquals("GRN-20261130-ABCD", response.getBody().getGrnNumber());
    assertEquals(1, response.getBody().getItems().size());
  }

  @Test
  @DisplayName("Should retrieve all Goods Receipts for a PO with 200 OK")
  void testGetGoodsReceiptsForPo_Success() throws Exception {
    GoodsReceiptDto receiptDto =
        GoodsReceiptDto.builder()
            .id(500L)
            .purchaseOrderId(100L)
            .grnNumber("GRN-20261130-ABCD")
            .build();

    when(purchaseOrderService.getGoodsReceiptsForPo(anyString(), anyString(), eq(100L)))
        .thenReturn(List.of(receiptDto));

    ResponseEntity<List<GoodsReceiptDto>> response =
        purchaseOrderController.getGoodsReceiptsForPo("corr-123", 100L);

    assertNotNull(response);
    assertEquals(HttpStatus.OK, response.getStatusCode());
    assertEquals(1, response.getBody().size());
    assertEquals("GRN-20261130-ABCD", response.getBody().get(0).getGrnNumber());
  }
}
