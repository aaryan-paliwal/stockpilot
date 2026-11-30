package com.stockiq.inventory.repository;

import com.stockiq.inventory.dto.SalesOrderDto;
import com.stockiq.inventory.dto.SalesOrderItemDto;
import com.stockiq.inventory.entity.SalesOrder;
import com.stockiq.inventory.entity.SalesOrderItem;
import java.util.List;
import java.util.Optional;

public interface SalesOrderRepository {

  long save(String correlationId, String logKey, SalesOrder so) throws Exception;

  int update(String correlationId, String logKey, SalesOrder so) throws Exception;

  Optional<SalesOrder> findById(String correlationId, String logKey, long id) throws Exception;

  Optional<SalesOrder> findByIdForUpdate(String correlationId, String logKey, long id) throws Exception;

  Optional<SalesOrderDto> findDtoById(String correlationId, String logKey, long id) throws Exception;

  List<SalesOrderDto> findAll(
      String correlationId,
      String logKey,
      String status,
      Long warehouseId,
      String search,
      int page,
      int size)
      throws Exception;

  long countAll(
      String correlationId, String logKey, String status, Long warehouseId, String search)
      throws Exception;

  long saveItem(String correlationId, String logKey, SalesOrderItem item) throws Exception;

  int updateItem(String correlationId, String logKey, SalesOrderItem item) throws Exception;

  Optional<SalesOrderItem> findItemById(String correlationId, String logKey, long itemId) throws Exception;

  Optional<SalesOrderItem> findItemByIdForUpdate(String correlationId, String logKey, long itemId)
      throws Exception;

  List<SalesOrderItemDto> findItemsBySoId(String correlationId, String logKey, long soId) throws Exception;
}
