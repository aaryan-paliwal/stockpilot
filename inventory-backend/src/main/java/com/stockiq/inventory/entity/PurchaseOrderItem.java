package com.stockiq.inventory.entity;

import java.math.BigDecimal;
import java.sql.Timestamp;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PurchaseOrderItem {
  private long id;
  private long purchaseOrderId;
  private Long userId;
  private long productId;
  private int orderedQty;
  private int receivedQty;
  private BigDecimal unitCost;
  private BigDecimal totalCost;
  private Timestamp createdAt;
  private Timestamp updatedAt;
}
