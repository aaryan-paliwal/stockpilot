package com.stockiq.inventory.service;

import com.stockiq.inventory.common.exception.GeneralStatusCodeErrorException;
import com.stockiq.inventory.dto.*;
import java.util.List;

public interface SalesOrderService {

  SalesOrderDto createSalesOrder(
      String correlationId, String logKey, CreateSalesOrderRequest request)
      throws GeneralStatusCodeErrorException;

  SalesOrderDto confirmSalesOrder(String correlationId, String logKey, long id)
      throws GeneralStatusCodeErrorException;

  SalesOrderDto cancelSalesOrder(String correlationId, String logKey, long id, String reason)
      throws GeneralStatusCodeErrorException;

  SalesShipmentDto fulfillSalesOrder(
      String correlationId, String logKey, long id, FulfillSalesOrderRequest request)
      throws GeneralStatusCodeErrorException;

  AtpResponseDto checkAtp(String correlationId, String logKey, long warehouseId, long productId)
      throws GeneralStatusCodeErrorException;

  SalesOrderDto getSalesOrderById(String correlationId, String logKey, long id)
      throws GeneralStatusCodeErrorException;

  List<SalesOrderDto> listSalesOrders(
      String correlationId,
      String logKey,
      int page,
      int size,
      String status,
      Long warehouseId,
      String search)
      throws GeneralStatusCodeErrorException;

  long countSalesOrders(
      String correlationId, String logKey, String status, Long warehouseId, String search)
      throws GeneralStatusCodeErrorException;

  List<SalesShipmentDto> getShipmentsByOrderId(String correlationId, String logKey, long orderId)
      throws GeneralStatusCodeErrorException;
}
