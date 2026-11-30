package com.stockiq.inventory.dto;

import java.math.BigDecimal;
import java.util.List;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SalesOrderDto {
  private Long id;
  private String soNumber;
  private String customerName;
  private String customerEmail;
  private String customerPhone;
  private String shippingAddress;
  private Long warehouseId;
  private String warehouseCode;
  private String warehouseName;
  private String status;
  private BigDecimal totalAmount;
  private String orderDate;
  private String expectedShipDate;
  private String notes;
  private String createdBy;
  private String confirmedAt;
  private String completedAt;
  private String createdAt;
  private String updatedAt;

  private Integer itemsCount;
  private Integer totalOrderedQty;
  private Integer totalReservedQty;
  private Integer totalShippedQty;

  private List<SalesOrderItemDto> items;
}
