package com.stockiq.inventory.entity;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.LocalDate;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SalesOrder {
  private long id;
  private Long userId;
  private String soNumber;
  private String customerName;
  private String customerEmail;
  private String customerPhone;
  private String shippingAddress;
  private long warehouseId;
  private String status; // DRAFT, CONFIRMED, PARTIALLY_SHIPPED, SHIPPED, CANCELLED
  private BigDecimal totalAmount;
  private LocalDate orderDate;
  private LocalDate expectedShipDate;
  private String notes;
  private String createdBy;
  private Timestamp confirmedAt;
  private Timestamp completedAt;
  private Timestamp createdAt;
  private Timestamp updatedAt;
}
