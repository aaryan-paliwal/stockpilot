package com.stockiq.inventory.dto;

import java.util.List;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SalesShipmentDto {
  private Long id;
  private Long salesOrderId;
  private String soNumber;
  private String shipmentNumber;
  private Long warehouseId;
  private String warehouseCode;
  private String warehouseName;
  private String carrier;
  private String trackingNumber;
  private String shippedBy;
  private String notes;
  private String shippedAt;

  private List<SalesShipmentItemDto> items;
}
