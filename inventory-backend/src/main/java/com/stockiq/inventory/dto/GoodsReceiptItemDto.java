package com.stockiq.inventory.dto;

import java.sql.Timestamp;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GoodsReceiptItemDto {
  private long id;
  private long goodsReceiptId;
  private long purchaseOrderItemId;
  private long productId;
  private String productName;
  private String productSku;
  private Long batchId;
  private String batchNumber;
  private int qtyReceived;
  private Timestamp createdAt;
}
