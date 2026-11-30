package com.stockiq.inventory.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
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
public class CreateSalesOrderRequest {

  @NotBlank(message = "Customer name is required")
  private String customerName;

  private String customerEmail;
  private String customerPhone;
  private String shippingAddress;

  @NotNull(message = "Fulfillment warehouse ID is required")
  private Long warehouseId;

  private LocalDate expectedShipDate;
  private String notes;

  private boolean autoConfirm;

  @NotEmpty(message = "Sales order must contain at least one line item")
  @Valid
  private List<CreateSalesOrderItemRequest> items;

  @Data
  @NoArgsConstructor
  @AllArgsConstructor
  @Builder
  public static class CreateSalesOrderItemRequest {
    @NotNull(message = "Product ID is required")
    private Long productId;

    @NotNull(message = "Ordered quantity is required")
    @Positive(message = "Ordered quantity must be greater than zero")
    private Integer orderedQty;

    @NotNull(message = "Unit price is required")
    private BigDecimal unitPrice;
  }
}
