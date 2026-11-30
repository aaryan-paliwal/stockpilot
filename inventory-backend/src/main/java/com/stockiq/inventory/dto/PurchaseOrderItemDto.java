package com.stockiq.inventory.dto;

import java.math.BigDecimal;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PurchaseOrderItemDto {
  private long id;
  private long purchaseOrderId;
  private long productId;
  private String productName;
  private String productSku;
  private String productUom;
  private int orderedQty;
  private int receivedQty;
  private BigDecimal unitCost;
  private BigDecimal totalCost;
}
