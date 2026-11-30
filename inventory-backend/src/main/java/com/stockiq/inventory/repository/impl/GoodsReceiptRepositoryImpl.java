package com.stockiq.inventory.repository.impl;

import com.stockiq.inventory.common.util.ActivityLog;
import com.stockiq.inventory.common.util.SecurityUtils;
import com.stockiq.inventory.dto.GoodsReceiptDto;
import com.stockiq.inventory.dto.GoodsReceiptItemDto;
import com.stockiq.inventory.entity.GoodsReceipt;
import com.stockiq.inventory.entity.GoodsReceiptItem;
import com.stockiq.inventory.repository.GoodsReceiptRepository;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class GoodsReceiptRepositoryImpl implements GoodsReceiptRepository {

  private static final String REPO_IMPL = "goods_receipt_repository_impl";
  private static final String INIT_LOG = "init_log";

  private final NamedParameterJdbcTemplate jdbcTemplate;

  public GoodsReceiptRepositoryImpl(NamedParameterJdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  private final RowMapper<GoodsReceiptDto> receiptDtoRowMapper =
      (rs, rowNum) ->
          GoodsReceiptDto.builder()
              .id(rs.getLong("id"))
              .purchaseOrderId(rs.getLong("purchase_order_id"))
              .poNumber(rs.getString("po_number"))
              .grnNumber(rs.getString("grn_number"))
              .warehouseId(rs.getLong("warehouse_id"))
              .warehouseCode(rs.getString("warehouse_code"))
              .warehouseName(rs.getString("warehouse_name"))
              .receivedBy(rs.getString("received_by"))
              .notes(rs.getString("notes"))
              .receivedAt(rs.getTimestamp("received_at"))
              .build();

  private final RowMapper<GoodsReceiptItemDto> itemDtoRowMapper =
      (rs, rowNum) ->
          GoodsReceiptItemDto.builder()
              .id(rs.getLong("id"))
              .goodsReceiptId(rs.getLong("goods_receipt_id"))
              .purchaseOrderItemId(rs.getLong("purchase_order_item_id"))
              .productId(rs.getLong("product_id"))
              .productName(rs.getString("product_name"))
              .productSku(rs.getString("product_sku"))
              .batchId(readNullableLong(rs, "batch_id"))
              .batchNumber(rs.getString("batch_number"))
              .qtyReceived(rs.getInt("qty_received"))
              .createdAt(rs.getTimestamp("created_at"))
              .build();

  private static Long readNullableLong(ResultSet rs, String column) throws SQLException {
    long value = rs.getLong(column);
    return rs.wasNull() ? null : value;
  }

  @Override
  public long saveReceipt(String correlationId, String logKey, GoodsReceipt receipt)
      throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql =
        """
        INSERT INTO goods_receipts (
            user_id, purchase_order_id, grn_number,
            warehouse_id, received_by, notes
        ) VALUES (
            :userId, :poId, :grnNumber,
            :warehouseId, :receivedBy, :notes
        )
        RETURNING id
        """;

    MapSqlParameterSource params =
        new MapSqlParameterSource()
            .addValue("userId", currentUserId)
            .addValue("poId", receipt.getPurchaseOrderId())
            .addValue("grnNumber", receipt.getGrnNumber())
            .addValue("warehouseId", receipt.getWarehouseId())
            .addValue("receivedBy", receipt.getReceivedBy())
            .addValue("notes", receipt.getNotes());

    Long id = jdbcTemplate.queryForObject(sql, params, Long.class);
    return id != null ? id : 0L;
  }

  @Override
  public long saveReceiptItem(String correlationId, String logKey, GoodsReceiptItem item)
      throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);

    String sql =
        """
        INSERT INTO goods_receipt_items (
            goods_receipt_id, purchase_order_item_id,
            product_id, batch_id, qty_received
        ) VALUES (
            :goodsReceiptId, :poItemId,
            :productId, :batchId, :qtyReceived
        )
        RETURNING id
        """;

    MapSqlParameterSource params =
        new MapSqlParameterSource()
            .addValue("goodsReceiptId", item.getGoodsReceiptId())
            .addValue("poItemId", item.getPurchaseOrderItemId())
            .addValue("productId", item.getProductId())
            .addValue("batchId", item.getBatchId())
            .addValue("qtyReceived", item.getQtyReceived());

    Long id = jdbcTemplate.queryForObject(sql, params, Long.class);
    return id != null ? id : 0L;
  }

  @Override
  public List<GoodsReceiptDto> findReceiptsByPoId(String correlationId, String logKey, long poId)
      throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql =
        """
        SELECT gr.*,
               po.po_number,
               w.code AS warehouse_code,
               w.name AS warehouse_name
        FROM goods_receipts gr
        JOIN purchase_orders po ON gr.purchase_order_id = po.id
        JOIN warehouses w ON gr.warehouse_id = w.id
        WHERE gr.purchase_order_id = :poId AND gr.user_id = :userId
        ORDER BY gr.id DESC
        """;

    MapSqlParameterSource params =
        new MapSqlParameterSource().addValue("poId", poId).addValue("userId", currentUserId);

    return jdbcTemplate.query(sql, params, receiptDtoRowMapper);
  }

  @Override
  public List<GoodsReceiptItemDto> findItemsByReceiptId(
      String correlationId, String logKey, long receiptId) throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);

    String sql =
        """
        SELECT gri.*,
               p.name AS product_name,
               p.sku AS product_sku,
               pb.batch_number
        FROM goods_receipt_items gri
        JOIN products p ON gri.product_id = p.id
        LEFT JOIN product_batches pb ON gri.batch_id = pb.id
        WHERE gri.goods_receipt_id = :receiptId
        ORDER BY gri.id ASC
        """;

    MapSqlParameterSource params = new MapSqlParameterSource().addValue("receiptId", receiptId);
    return jdbcTemplate.query(sql, params, itemDtoRowMapper);
  }
}
