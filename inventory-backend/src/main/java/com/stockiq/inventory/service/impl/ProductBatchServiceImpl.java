package com.stockiq.inventory.service.impl;

import com.stockiq.inventory.common.exception.GeneralStatusCodeErrorException;
import com.stockiq.inventory.common.util.ActivityLog;
import com.stockiq.inventory.common.util.ErrorMessage;
import com.stockiq.inventory.common.util.SecurityUtils;
import com.stockiq.inventory.dto.BatchInventoryDto;
import com.stockiq.inventory.dto.ProductBatchDto;
import com.stockiq.inventory.entity.ProductBatch;
import com.stockiq.inventory.repository.BatchInventoryRepository;
import com.stockiq.inventory.repository.ProductBatchRepository;
import com.stockiq.inventory.service.ProductBatchService;
import java.sql.Date;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(rollbackFor = Exception.class)
public class ProductBatchServiceImpl implements ProductBatchService {

  private static final String SERVICE_NAME = "product_batch_service";

  private final ProductBatchRepository productBatchRepository;
  private final BatchInventoryRepository batchInventoryRepository;

  public ProductBatchServiceImpl(
      ProductBatchRepository productBatchRepository,
      BatchInventoryRepository batchInventoryRepository) {
    this.productBatchRepository = productBatchRepository;
    this.batchInventoryRepository = batchInventoryRepository;
  }

  @Override
  public ProductBatchDto createBatch(String correlationId, String logKey, ProductBatchDto dto) {
    ActivityLog.logInfo(correlationId, logKey, SERVICE_NAME, "create_batch");

    Long authUserId = SecurityUtils.getCurrentUserIdAsLong();
    if (authUserId == null) {
      authUserId = 1L;
    }

    ProductBatch batch =
        ProductBatch.builder()
            .userId(authUserId)
            .productId(dto.getProductId())
            .batchNumber(dto.getBatchNumber())
            .mfgDate(dto.getMfgDate() != null ? Date.valueOf(dto.getMfgDate()) : null)
            .expiryDate(dto.getExpiryDate() != null ? Date.valueOf(dto.getExpiryDate()) : null)
            .costPrice(dto.getCostPrice() != null ? dto.getCostPrice() : java.math.BigDecimal.ZERO)
            .costEstimated(Boolean.TRUE.equals(dto.getCostEstimated()))
            .status(dto.getStatus() != null ? dto.getStatus() : "ACTIVE")
            .createdAt(Timestamp.valueOf(LocalDateTime.now()))
            .updatedAt(Timestamp.valueOf(LocalDateTime.now()))
            .build();

    try {
      long id = productBatchRepository.save(correlationId, logKey, batch);
      dto.setId(id);
      return dto;
    } catch (Exception e) {
      ActivityLog.logError(correlationId, logKey, SERVICE_NAME, "create_batch_error", e.getMessage());
      throw new GeneralStatusCodeErrorException(
          new ErrorMessage(
              "Failed to register product lot/batch: " + e.getMessage(),
              "Batch Creation Error",
              HttpStatus.BAD_REQUEST,
              400,
              "BATCH_CREATE_FAILED",
              LocalDateTime.now().toString(),
              null));
    }
  }

  @Override
  @Transactional(readOnly = true)
  public List<ProductBatchDto> getBatchesByProduct(String correlationId, String logKey, long productId) {
    ActivityLog.logInfo(correlationId, logKey, SERVICE_NAME, "get_batches_by_product");
    try {
      return productBatchRepository.findByProductId(correlationId, logKey, productId);
    } catch (Exception e) {
      ActivityLog.logError(correlationId, logKey, SERVICE_NAME, "get_batches_error", e.getMessage());
      return Collections.emptyList();
    }
  }

  @Override
  @Transactional(readOnly = true)
  public List<ProductBatchDto> getExpiringBatches(String correlationId, String logKey, int daysThreshold) {
    ActivityLog.logInfo(correlationId, logKey, SERVICE_NAME, "get_expiring_batches");
    try {
      return productBatchRepository.findExpiringBatches(correlationId, logKey, daysThreshold);
    } catch (Exception e) {
      ActivityLog.logError(correlationId, logKey, SERVICE_NAME, "get_expiring_error", e.getMessage());
      return Collections.emptyList();
    }
  }

  @Override
  @Transactional(readOnly = true)
  public List<BatchInventoryDto> getFefoRecommendations(
      String correlationId, String logKey, long warehouseId, long productId) {
    ActivityLog.logInfo(correlationId, logKey, SERVICE_NAME, "get_fefo_recommendations");
    try {
      return batchInventoryRepository.findFefoCandidates(correlationId, logKey, warehouseId, productId);
    } catch (Exception e) {
      ActivityLog.logError(correlationId, logKey, SERVICE_NAME, "get_fefo_error", e.getMessage());
      return Collections.emptyList();
    }
  }
}
