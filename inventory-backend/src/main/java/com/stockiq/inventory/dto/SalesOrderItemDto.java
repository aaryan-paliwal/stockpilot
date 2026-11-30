package com.stockiq.inventory.dto;

import java.math.BigDecimal;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SalesOrderItemDto {
  private Long id;
  private Long salesOrderId;
  private Long productId;
  private String productSku;
  private String productName;
  private Integer orderedQty;
  private Integer reservedQty;
  private Integer shippedQty;
  private Integer remainingQty;
  private BigDecimal unitPrice;
  private BigDecimal totalPrice;
}
