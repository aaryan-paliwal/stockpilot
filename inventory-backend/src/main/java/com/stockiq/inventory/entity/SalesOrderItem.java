package com.stockiq.inventory.entity;

import java.math.BigDecimal;
import java.sql.Timestamp;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SalesOrderItem {
  private long id;
  private long salesOrderId;
  private Long userId;
  private long productId;
  private int orderedQty;
  private int reservedQty;
  private int shippedQty;
  private BigDecimal unitPrice;
  private BigDecimal totalPrice;
  private Timestamp createdAt;
  private Timestamp updatedAt;
}
