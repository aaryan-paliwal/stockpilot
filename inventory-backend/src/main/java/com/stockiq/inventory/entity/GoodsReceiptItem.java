package com.stockiq.inventory.entity;

import java.sql.Timestamp;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GoodsReceiptItem {
  private long id;
  private long goodsReceiptId;
  private long purchaseOrderItemId;
  private long productId;
  private Long batchId;
  private int qtyReceived;
  private Timestamp createdAt;
}
