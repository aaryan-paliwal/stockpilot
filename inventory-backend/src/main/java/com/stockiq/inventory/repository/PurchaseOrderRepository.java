package com.stockiq.inventory.repository;

import com.stockiq.inventory.dto.PurchaseOrderDto;
import com.stockiq.inventory.dto.PurchaseOrderItemDto;
import com.stockiq.inventory.entity.PurchaseOrder;
import com.stockiq.inventory.entity.PurchaseOrderItem;
import java.util.List;
import java.util.Optional;

public interface PurchaseOrderRepository {

  long save(String correlationId, String logKey, PurchaseOrder po) throws Exception;

  int update(String correlationId, String logKey, PurchaseOrder po) throws Exception;

  Optional<PurchaseOrder> findById(String correlationId, String logKey, long id) throws Exception;

  Optional<PurchaseOrder> findByIdForUpdate(String correlationId, String logKey, long id) throws Exception;

  Optional<PurchaseOrderDto> findDtoById(String correlationId, String logKey, long id) throws Exception;

  List<PurchaseOrderDto> findAll(
      String correlationId,
      String logKey,
      String status,
      Long supplierId,
      Long warehouseId,
      int page,
      int size)
      throws Exception;

  long countAll(
      String correlationId, String logKey, String status, Long supplierId, Long warehouseId)
      throws Exception;

  long saveItem(String correlationId, String logKey, PurchaseOrderItem item) throws Exception;

  int updateItem(String correlationId, String logKey, PurchaseOrderItem item) throws Exception;

  Optional<PurchaseOrderItem> findItemById(String correlationId, String logKey, long itemId) throws Exception;

  Optional<PurchaseOrderItem> findItemByIdForUpdate(String correlationId, String logKey, long itemId)
      throws Exception;

  List<PurchaseOrderItemDto> findItemsByPoId(String correlationId, String logKey, long poId) throws Exception;
}
