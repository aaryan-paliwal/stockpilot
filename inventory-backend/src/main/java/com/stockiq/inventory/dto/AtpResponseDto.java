package com.stockiq.inventory.dto;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AtpResponseDto {
  private Long warehouseId;
  private String warehouseCode;
  private String warehouseName;
  private Long productId;
  private String productSku;
  private String productName;
  private Integer onHandQty;
  private Integer reservedQty;
  private Integer atpQty;
}
