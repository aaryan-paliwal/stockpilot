package com.stockiq.inventory.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.util.List;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FulfillSalesOrderRequest {

  private String carrier;
  private String trackingNumber;
  private String notes;

  @NotEmpty(message = "Fulfillment must contain at least one item")
  @Valid
  private List<FulfillItemRequest> items;

  @Data
  @NoArgsConstructor
  @AllArgsConstructor
  @Builder
  public static class FulfillItemRequest {
    @NotNull(message = "Sales order item ID is required")
    private Long salesOrderItemId;

    @NotNull(message = "Quantity to ship is required")
    @Positive(message = "Quantity to ship must be positive")
    private Integer qtyToShip;

    private Long batchId;
    private String batchNumber;
  }
}
