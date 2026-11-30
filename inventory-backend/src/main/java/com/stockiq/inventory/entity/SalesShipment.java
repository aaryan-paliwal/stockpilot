package com.stockiq.inventory.entity;

import java.sql.Timestamp;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SalesShipment {
  private long id;
  private Long userId;
  private long salesOrderId;
  private String shipmentNumber;
  private long warehouseId;
  private String carrier;
  private String trackingNumber;
  private String shippedBy;
  private String notes;
  private Timestamp shippedAt;
}
