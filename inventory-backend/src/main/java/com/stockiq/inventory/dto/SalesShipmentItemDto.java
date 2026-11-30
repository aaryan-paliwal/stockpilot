package com.stockiq.inventory.dto;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SalesShipmentItemDto {
  private Long id;
  private Long salesShipmentId;
  private Long salesOrderItemId;
  private Long productId;
  private String productName;
  private String productSku;
  private Long batchId;
  private String batchNumber;
  private Integer shippedQty;
}
