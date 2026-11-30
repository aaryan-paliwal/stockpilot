package com.stockiq.inventory.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.time.LocalDate;
import java.util.List;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReceiveGoodsRequest {

  private String notes;

  @NotEmpty(message = "Receiving notice must contain at least one line item")
  @Valid
  private List<ReceiveItemRequest> items;

  @Data
  @NoArgsConstructor
  @AllArgsConstructor
  @Builder
  public static class ReceiveItemRequest {
    @NotNull(message = "Purchase order line item ID is required")
    private Long purchaseOrderItemId;

    @Positive(message = "Received quantity must be greater than zero")
    private int qtyReceived;

    private String batchNumber;
    private LocalDate expiryDate;
    private LocalDate mfgDate;
  }
}
