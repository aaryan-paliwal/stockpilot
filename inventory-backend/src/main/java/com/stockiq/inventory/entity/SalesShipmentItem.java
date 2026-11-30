package com.stockiq.inventory.entity;

import java.sql.Timestamp;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SalesShipmentItem {
  private long id;
  private long salesShipmentId;
  private long salesOrderItemId;
  private Long userId;
  private long productId;
  private int shippedQty;
  private Long batchId;
  private Timestamp createdAt;
}
