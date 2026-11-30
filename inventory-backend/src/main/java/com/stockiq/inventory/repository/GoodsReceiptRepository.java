package com.stockiq.inventory.repository;

import com.stockiq.inventory.dto.GoodsReceiptDto;
import com.stockiq.inventory.dto.GoodsReceiptItemDto;
import com.stockiq.inventory.entity.GoodsReceipt;
import com.stockiq.inventory.entity.GoodsReceiptItem;
import java.util.List;

public interface GoodsReceiptRepository {

  long saveReceipt(String correlationId, String logKey, GoodsReceipt receipt) throws Exception;

  long saveReceiptItem(String correlationId, String logKey, GoodsReceiptItem item) throws Exception;

  List<GoodsReceiptDto> findReceiptsByPoId(String correlationId, String logKey, long poId) throws Exception;

  List<GoodsReceiptItemDto> findItemsByReceiptId(String correlationId, String logKey, long receiptId)
      throws Exception;
}
