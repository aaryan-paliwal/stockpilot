package com.stockiq.inventory.service;

import com.stockiq.inventory.common.exception.GeneralStatusCodeErrorException;
import com.stockiq.inventory.dto.*;
import java.util.List;

public interface PurchaseOrderService {

  PurchaseOrderDto createPurchaseOrder(
      String correlationId, String logKey, CreatePurchaseOrderRequest request)
      throws GeneralStatusCodeErrorException;

  PurchaseOrderDto getPurchaseOrderById(String correlationId, String logKey, long id)
      throws GeneralStatusCodeErrorException;

  List<PurchaseOrderDto> listPurchaseOrders(
      String correlationId,
      String logKey,
      String status,
      Long supplierId,
      Long warehouseId,
      int page,
      int size)
      throws GeneralStatusCodeErrorException;

  long countPurchaseOrders(
      String correlationId, String logKey, String status, Long supplierId, Long warehouseId)
      throws GeneralStatusCodeErrorException;

  PurchaseOrderDto issuePurchaseOrder(String correlationId, String logKey, long id)
      throws GeneralStatusCodeErrorException;

  PurchaseOrderDto cancelPurchaseOrder(
      String correlationId, String logKey, long id, String reason)
      throws GeneralStatusCodeErrorException;

  GoodsReceiptDto receiveGoods(
      String correlationId, String logKey, long poId, ReceiveGoodsRequest request)
      throws GeneralStatusCodeErrorException;

  List<GoodsReceiptDto> getGoodsReceiptsForPo(String correlationId, String logKey, long poId)
      throws GeneralStatusCodeErrorException;
}
