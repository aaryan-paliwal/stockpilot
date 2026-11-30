package com.stockiq.inventory.controller;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.stockiq.inventory.common.enums.order.SalesOrderStatus;
import com.stockiq.inventory.dto.*;
import com.stockiq.inventory.service.SalesOrderService;
import java.math.BigDecimal;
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
@DisplayName("SalesOrderController Unit Tests")
class SalesOrderControllerTest {

  @Mock private SalesOrderService salesOrderService;

  @InjectMocks private SalesOrderController salesOrderController;

  private SalesOrderDto sampleSoDto;

  @BeforeEach
  void setUp() {
    sampleSoDto =
        SalesOrderDto.builder()
            .id(200L)
            .soNumber("SO-20261130-TEST")
            .customerName("Apex Logistics Corp")
            .customerEmail("purchasing@apexlogistics.com")
            .customerPhone("+1-555-0199")
            .shippingAddress("742 Evergreen Terrace, Sector 4, CA")
            .warehouseId(10L)
            .warehouseCode("WH-MAIN")
            .warehouseName("Primary Distribution Center")
            .status(SalesOrderStatus.DRAFT.name())
            .totalAmount(new BigDecimal("7500.00"))
            .orderDate("2026-11-30")
            .expectedShipDate("2026-12-05")
            .notes("Priority order for West Coast distribution")
            .createdBy("1")
            .items(
                List.of(
                    SalesOrderItemDto.builder()
                        .id(10L)
                        .salesOrderId(200L)
                        .productId(50L)
                        .productName("Industrial Sensor X1")
                        .productSku("SKU-IND-X1")
                        .orderedQty(50)
                        .reservedQty(0)
                        .shippedQty(0)
                        .remainingQty(50)
                        .unitPrice(new BigDecimal("150.00"))
                        .totalPrice(new BigDecimal("7500.00"))
                        .build()))
            .build();
  }

  @Test
  @DisplayName("Should create draft sales order successfully with 201 Created")
  void testCreateSalesOrder_Success() throws Exception {
    CreateSalesOrderRequest req =
        CreateSalesOrderRequest.builder()
            .customerName("Apex Logistics Corp")
            .customerEmail("purchasing@apexlogistics.com")
            .customerPhone("+1-555-0199")
            .shippingAddress("742 Evergreen Terrace, Sector 4, CA")
            .warehouseId(10L)
            .notes("Priority order")
            .items(
                List.of(
                    CreateSalesOrderRequest.CreateSalesOrderItemRequest.builder()
                        .productId(50L)
                        .orderedQty(50)
                        .unitPrice(new BigDecimal("150.00"))
                        .build()))
            .build();

    when(salesOrderService.createSalesOrder(
            anyString(), anyString(), any(CreateSalesOrderRequest.class)))
        .thenReturn(sampleSoDto);

    ResponseEntity<SalesOrderDto> response =
        salesOrderController.createSalesOrder("corr-123", req);

    assertNotNull(response);
    assertEquals(HttpStatus.CREATED, response.getStatusCode());
    assertNotNull(response.getBody());
    assertEquals("SO-20261130-TEST", response.getBody().getSoNumber());
    assertEquals("Apex Logistics Corp", response.getBody().getCustomerName());
    assertEquals(1, response.getBody().getItems().size());
  }

  @Test
  @DisplayName("Should retrieve sales order by ID with 200 OK")
  void testGetSalesOrderById_Success() throws Exception {
    when(salesOrderService.getSalesOrderById(anyString(), anyString(), eq(200L)))
        .thenReturn(sampleSoDto);

    ResponseEntity<SalesOrderDto> response =
        salesOrderController.getSalesOrderById("corr-123", 200L);

    assertNotNull(response);
    assertEquals(HttpStatus.OK, response.getStatusCode());
    assertEquals(200L, response.getBody().getId());
    assertEquals("DRAFT", response.getBody().getStatus());
  }

  @Test
  @DisplayName("Should list sales orders with pagination metadata")
  void testListSalesOrders_Success() throws Exception {
    when(salesOrderService.listSalesOrders(
            anyString(), anyString(), eq(0), eq(20), isNull(), isNull(), isNull()))
        .thenReturn(List.of(sampleSoDto));
    when(salesOrderService.countSalesOrders(
            anyString(), anyString(), isNull(), isNull(), isNull()))
        .thenReturn(1L);

    ResponseEntity<Map<String, Object>> response =
        salesOrderController.listSalesOrders("corr-123", null, null, null, 0, 20);

    assertNotNull(response);
    assertEquals(HttpStatus.OK, response.getStatusCode());
    Map<String, Object> body = response.getBody();
    assertNotNull(body);
    assertEquals(1L, body.get("totalElements"));
    assertEquals(1, body.get("totalPages"));
  }

  @Test
  @DisplayName("Should confirm sales order & reserve ATP stock with 200 OK")
  void testConfirmSalesOrder_Success() throws Exception {
    sampleSoDto.setStatus(SalesOrderStatus.CONFIRMED.name());
    sampleSoDto.setConfirmedAt("2026-11-30 14:00:00");
    sampleSoDto.getItems().get(0).setReservedQty(50);

    when(salesOrderService.confirmSalesOrder(anyString(), anyString(), eq(200L)))
        .thenReturn(sampleSoDto);

    ResponseEntity<SalesOrderDto> response =
        salesOrderController.confirmSalesOrder("corr-123", 200L);

    assertNotNull(response);
    assertEquals(HttpStatus.OK, response.getStatusCode());
    assertEquals("CONFIRMED", response.getBody().getStatus());
    assertEquals(50, response.getBody().getItems().get(0).getReservedQty());
  }

  @Test
  @DisplayName("Should cancel sales order & release reservations with 200 OK")
  void testCancelSalesOrder_Success() throws Exception {
    sampleSoDto.setStatus(SalesOrderStatus.CANCELLED.name());

    when(salesOrderService.cancelSalesOrder(anyString(), anyString(), eq(200L), any()))
        .thenReturn(sampleSoDto);

    ResponseEntity<SalesOrderDto> response =
        salesOrderController.cancelSalesOrder("corr-123", 200L, "Customer request");

    assertNotNull(response);
    assertEquals(HttpStatus.OK, response.getStatusCode());
    assertEquals("CANCELLED", response.getBody().getStatus());
  }

  @Test
  @DisplayName("Should fulfill sales order and generate dispatch note with 201 Created")
  void testFulfillSalesOrder_Success() throws Exception {
    FulfillSalesOrderRequest req =
        FulfillSalesOrderRequest.builder()
            .carrier("FedEx Freight")
            .trackingNumber("TRK-992834-US")
            .notes("Dock 2 Dispatch")
            .items(
                List.of(
                    FulfillSalesOrderRequest.FulfillItemRequest.builder()
                        .salesOrderItemId(10L)
                        .qtyToShip(50)
                        .batchNumber("BATCH-2026-X1")
                        .build()))
            .build();

    SalesShipmentDto shipmentDto =
        SalesShipmentDto.builder()
            .id(700L)
            .salesOrderId(200L)
            .soNumber("SO-20261130-TEST")
            .shipmentNumber("SHP-20261130-ABCD")
            .warehouseId(10L)
            .warehouseCode("WH-MAIN")
            .warehouseName("Primary Distribution Center")
            .carrier("FedEx Freight")
            .trackingNumber("TRK-992834-US")
            .shippedBy("1")
            .notes("Dock 2 Dispatch")
            .shippedAt("2026-11-30 15:30:00")
            .items(
                List.of(
                    SalesShipmentItemDto.builder()
                        .id(1L)
                        .salesShipmentId(700L)
                        .salesOrderItemId(10L)
                        .productId(50L)
                        .productName("Industrial Sensor X1")
                        .productSku("SKU-IND-X1")
                        .batchNumber("BATCH-2026-X1")
                        .shippedQty(50)
                        .build()))
            .build();

    when(salesOrderService.fulfillSalesOrder(
            anyString(), anyString(), eq(200L), any(FulfillSalesOrderRequest.class)))
        .thenReturn(shipmentDto);

    ResponseEntity<SalesShipmentDto> response =
        salesOrderController.fulfillSalesOrder("corr-123", 200L, req);

    assertNotNull(response);
    assertEquals(HttpStatus.CREATED, response.getStatusCode());
    assertNotNull(response.getBody());
    assertEquals("SHP-20261130-ABCD", response.getBody().getShipmentNumber());
    assertEquals("FedEx Freight", response.getBody().getCarrier());
    assertEquals(1, response.getBody().getItems().size());
  }

  @Test
  @DisplayName("Should retrieve shipments for a sales order with 200 OK")
  void testGetShipmentsForSalesOrder_Success() throws Exception {
    SalesShipmentDto shipmentDto =
        SalesShipmentDto.builder()
            .id(700L)
            .salesOrderId(200L)
            .shipmentNumber("SHP-20261130-ABCD")
            .carrier("FedEx Freight")
            .build();

    when(salesOrderService.getShipmentsByOrderId(anyString(), anyString(), eq(200L)))
        .thenReturn(List.of(shipmentDto));

    ResponseEntity<List<SalesShipmentDto>> response =
        salesOrderController.getShipmentsForSalesOrder("corr-123", 200L);

    assertNotNull(response);
    assertEquals(HttpStatus.OK, response.getStatusCode());
    assertEquals(1, response.getBody().size());
    assertEquals("SHP-20261130-ABCD", response.getBody().get(0).getShipmentNumber());
  }

  @Test
  @DisplayName("Should query ATP stock calculation for warehouse and product with 200 OK")
  void testCheckAtp_Success() throws Exception {
    AtpResponseDto atpDto =
        AtpResponseDto.builder()
            .warehouseId(10L)
            .warehouseCode("WH-MAIN")
            .warehouseName("Primary Distribution Center")
            .productId(50L)
            .productSku("SKU-IND-X1")
            .productName("Industrial Sensor X1")
            .onHandQty(100)
            .reservedQty(30)
            .atpQty(70)
            .build();

    when(salesOrderService.checkAtp(anyString(), anyString(), eq(10L), eq(50L)))
        .thenReturn(atpDto);

    ResponseEntity<AtpResponseDto> response =
        salesOrderController.checkAtp("corr-123", 10L, 50L);

    assertNotNull(response);
    assertEquals(HttpStatus.OK, response.getStatusCode());
    assertEquals(100, response.getBody().getOnHandQty());
    assertEquals(30, response.getBody().getReservedQty());
    assertEquals(70, response.getBody().getAtpQty());
  }
}
