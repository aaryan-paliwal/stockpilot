package com.stockiq.inventory.service;

import com.stockiq.inventory.dto.BatchInventoryDto;
import com.stockiq.inventory.dto.ProductBatchDto;
import java.util.List;

public interface ProductBatchService {
  ProductBatchDto createBatch(String correlationId, String logKey, ProductBatchDto dto);
  List<ProductBatchDto> getBatchesByProduct(String correlationId, String logKey, long productId);
  List<ProductBatchDto> getExpiringBatches(String correlationId, String logKey, int daysThreshold);
  List<BatchInventoryDto> getFefoRecommendations(String correlationId, String logKey, long warehouseId, long productId);
}
