package com.stockiq.inventory.dto;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.List;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PurchaseOrderDto {
  private long id;
  private String poNumber;
  private long supplierId;
  private String supplierName;
  private long destinationWarehouseId;
  private String destinationWarehouseCode;
  private String destinationWarehouseName;
  private String status;
  private BigDecimal totalAmount;
  private LocalDate expectedDeliveryDate;
  private String notes;
  private String createdBy;
  private Timestamp issuedAt;
  private Timestamp completedAt;
  private Timestamp createdAt;
  private Timestamp updatedAt;
  private List<PurchaseOrderItemDto> items;
}
