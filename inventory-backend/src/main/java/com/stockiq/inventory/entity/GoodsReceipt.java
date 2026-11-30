package com.stockiq.inventory.entity;

import java.sql.Timestamp;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GoodsReceipt {
  private long id;
  private Long userId;
  private long purchaseOrderId;
  private String grnNumber;
  private long warehouseId;
  private String receivedBy;
  private String notes;
  private Timestamp receivedAt;
}
