package com.stockiq.inventory.controller;

import com.stockiq.inventory.dto.BatchInventoryDto;
import com.stockiq.inventory.dto.ProductBatchDto;
import com.stockiq.inventory.service.ProductBatchService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/batches")
public class ProductBatchController {

  private final ProductBatchService productBatchService;

  public ProductBatchController(ProductBatchService productBatchService) {
    this.productBatchService = productBatchService;
  }

  @PostMapping
  public ResponseEntity<ProductBatchDto> createBatch(
      @RequestHeader(value = "X-Correlation-Id", required = false) String correlationId,
      @Valid @RequestBody ProductBatchDto dto) {
    String corrId = correlationId != null ? correlationId : UUID.randomUUID().toString();
    ProductBatchDto created = productBatchService.createBatch(corrId, "create_batch", dto);
    return ResponseEntity.status(HttpStatus.CREATED).body(created);
  }

  @GetMapping("/product/{productId}")
  public ResponseEntity<List<ProductBatchDto>> getBatchesByProduct(
      @RequestHeader(value = "X-Correlation-Id", required = false) String correlationId,
      @PathVariable long productId) {
    String corrId = correlationId != null ? correlationId : UUID.randomUUID().toString();
    List<ProductBatchDto> list = productBatchService.getBatchesByProduct(corrId, "list_product_batches", productId);
    return ResponseEntity.ok(list);
  }

  @GetMapping("/expiring")
  public ResponseEntity<List<ProductBatchDto>> getExpiringBatches(
      @RequestHeader(value = "X-Correlation-Id", required = false) String correlationId,
      @RequestParam(defaultValue = "30") int days) {
    String corrId = correlationId != null ? correlationId : UUID.randomUUID().toString();
    List<ProductBatchDto> list = productBatchService.getExpiringBatches(corrId, "list_expiring_batches", days);
    return ResponseEntity.ok(list);
  }

  @GetMapping("/warehouse/{warehouseId}/product/{productId}/fefo")
  public ResponseEntity<List<BatchInventoryDto>> getFefoRecommendations(
      @RequestHeader(value = "X-Correlation-Id", required = false) String correlationId,
      @PathVariable long warehouseId,
      @PathVariable long productId) {
    String corrId = correlationId != null ? correlationId : UUID.randomUUID().toString();
    List<BatchInventoryDto> list = productBatchService.getFefoRecommendations(corrId, "get_fefo", warehouseId, productId);
    return ResponseEntity.ok(list);
  }
}
