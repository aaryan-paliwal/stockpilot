package com.stockiq.inventory.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreatePurchaseOrderRequest {

  @NotNull(message = "Supplier ID is required")
  private Long supplierId;

  @NotNull(message = "Destination warehouse ID is required")
  private Long destinationWarehouseId;

  private LocalDate expectedDeliveryDate;
  private String notes;

  @NotEmpty(message = "Purchase order must contain at least one item")
  @Valid
  private List<ItemRequest> items;

  @Data
  @NoArgsConstructor
  @AllArgsConstructor
  @Builder
  public static class ItemRequest {
    @NotNull(message = "Product ID is required")
    private Long productId;

    @Positive(message = "Ordered quantity must be greater than zero")
    private int orderedQty;

    @NotNull(message = "Unit cost is required")
    private BigDecimal unitCost;
  }
}
