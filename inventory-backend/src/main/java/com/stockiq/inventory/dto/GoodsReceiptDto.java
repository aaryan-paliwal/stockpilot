package com.stockiq.inventory.dto;

import java.sql.Timestamp;
import java.util.List;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GoodsReceiptDto {
  private long id;
  private long purchaseOrderId;
  private String poNumber;
  private String grnNumber;
  private long warehouseId;
  private String warehouseName;
  private String warehouseCode;
  private String receivedBy;
  private String notes;
  private Timestamp receivedAt;
  private List<GoodsReceiptItemDto> items;
}
