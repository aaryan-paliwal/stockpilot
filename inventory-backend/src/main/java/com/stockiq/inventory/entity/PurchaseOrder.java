package com.stockiq.inventory.entity;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.LocalDate;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PurchaseOrder {
  private long id;
  private Long userId;
  private String poNumber;
  private long supplierId;
  private long destinationWarehouseId;
  private String status; // DRAFT, ISSUED, PARTIALLY_RECEIVED, RECEIVED, CANCELLED
  private BigDecimal totalAmount;
  private LocalDate expectedDeliveryDate;
  private String notes;
  private String createdBy;
  private Timestamp issuedAt;
  private Timestamp completedAt;
  private Timestamp createdAt;
  private Timestamp updatedAt;
}
