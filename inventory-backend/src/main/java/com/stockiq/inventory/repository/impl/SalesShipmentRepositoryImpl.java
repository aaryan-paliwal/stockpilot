package com.stockiq.inventory.repository.impl;

import com.stockiq.inventory.common.util.ActivityLog;
import com.stockiq.inventory.common.util.SecurityUtils;
import com.stockiq.inventory.dto.SalesShipmentDto;
import com.stockiq.inventory.dto.SalesShipmentItemDto;
import com.stockiq.inventory.entity.SalesShipment;
import com.stockiq.inventory.entity.SalesShipmentItem;
import com.stockiq.inventory.repository.SalesShipmentRepository;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class SalesShipmentRepositoryImpl implements SalesShipmentRepository {

  private static final String REPO_IMPL = "sales_shipment_repository_impl";
  private static final String INIT_LOG = "init_log";

  private final NamedParameterJdbcTemplate jdbcTemplate;

  public SalesShipmentRepositoryImpl(NamedParameterJdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  private final RowMapper<SalesShipmentDto> shipmentDtoRowMapper =
      (rs, rowNum) ->
          SalesShipmentDto.builder()
              .id(rs.getLong("id"))
              .salesOrderId(rs.getLong("sales_order_id"))
              .soNumber(rs.getString("so_number"))
              .shipmentNumber(rs.getString("shipment_number"))
              .warehouseId(rs.getLong("warehouse_id"))
              .warehouseCode(rs.getString("warehouse_code"))
              .warehouseName(rs.getString("warehouse_name"))
              .carrier(rs.getString("carrier"))
              .trackingNumber(rs.getString("tracking_number"))
              .shippedBy(rs.getString("shipped_by"))
              .notes(rs.getString("notes"))
              .shippedAt(
                  rs.getTimestamp("shipped_at") != null
                      ? rs.getTimestamp("shipped_at").toString()
                      : null)
              .build();

  private final RowMapper<SalesShipmentItemDto> itemDtoRowMapper =
      (rs, rowNum) ->
          SalesShipmentItemDto.builder()
              .id(rs.getLong("id"))
              .salesShipmentId(rs.getLong("sales_shipment_id"))
              .salesOrderItemId(rs.getLong("sales_order_item_id"))
              .productId(rs.getLong("product_id"))
              .productName(rs.getString("product_name"))
              .productSku(rs.getString("product_sku"))
              .batchId(readNullableLong(rs, "batch_id"))
              .batchNumber(rs.getString("batch_number"))
              .shippedQty(rs.getInt("shipped_qty"))
              .build();

  private static Long readNullableLong(ResultSet rs, String column) throws SQLException {
    long value = rs.getLong(column);
    return rs.wasNull() ? null : value;
  }

  @Override
  public long saveShipment(String correlationId, String logKey, SalesShipment shipment)
      throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql =
        """
        INSERT INTO sales_shipments (
            user_id, sales_order_id, shipment_number,
            warehouse_id, carrier, tracking_number,
            shipped_by, notes
        ) VALUES (
            :userId, :salesOrderId, :shipmentNumber,
            :warehouseId, :carrier, :trackingNumber,
            :shippedBy, :notes
        )
        RETURNING id
        """;

    MapSqlParameterSource params =
        new MapSqlParameterSource()
            .addValue("userId", currentUserId)
            .addValue("salesOrderId", shipment.getSalesOrderId())
            .addValue("shipmentNumber", shipment.getShipmentNumber())
            .addValue("warehouseId", shipment.getWarehouseId())
            .addValue("carrier", shipment.getCarrier())
            .addValue("trackingNumber", shipment.getTrackingNumber())
            .addValue("shippedBy", shipment.getShippedBy())
            .addValue("notes", shipment.getNotes());

    Long id = jdbcTemplate.queryForObject(sql, params, Long.class);
    return id != null ? id : 0L;
  }

  @Override
  public long saveShipmentItem(String correlationId, String logKey, SalesShipmentItem item)
      throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql =
        """
        INSERT INTO sales_shipment_items (
            sales_shipment_id, sales_order_item_id, user_id,
            product_id, batch_id, shipped_qty
        ) VALUES (
            :salesShipmentId, :soItemId, :userId,
            :productId, :batchId, :shippedQty
        )
        RETURNING id
        """;

    MapSqlParameterSource params =
        new MapSqlParameterSource()
            .addValue("salesShipmentId", item.getSalesShipmentId())
            .addValue("soItemId", item.getSalesOrderItemId())
            .addValue("userId", currentUserId)
            .addValue("productId", item.getProductId())
            .addValue("batchId", item.getBatchId())
            .addValue("shippedQty", item.getShippedQty());

    Long id = jdbcTemplate.queryForObject(sql, params, Long.class);
    return id != null ? id : 0L;
  }

  @Override
  public List<SalesShipmentDto> findShipmentsBySoId(
      String correlationId, String logKey, long soId) throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql =
        """
        SELECT shp.*,
               so.so_number,
               w.code AS warehouse_code,
               w.name AS warehouse_name
        FROM sales_shipments shp
        JOIN sales_orders so ON shp.sales_order_id = so.id
        JOIN warehouses w ON shp.warehouse_id = w.id
        WHERE shp.sales_order_id = :soId AND shp.user_id = :userId
        ORDER BY shp.id DESC
        """;

    MapSqlParameterSource params =
        new MapSqlParameterSource().addValue("soId", soId).addValue("userId", currentUserId);

    return jdbcTemplate.query(sql, params, shipmentDtoRowMapper);
  }

  @Override
  public List<SalesShipmentItemDto> findItemsByShipmentId(
      String correlationId, String logKey, long shipmentId) throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);

    String sql =
        """
        SELECT ssi.*,
               p.name AS product_name,
               p.sku AS product_sku,
               pb.batch_number
        FROM sales_shipment_items ssi
        JOIN products p ON ssi.product_id = p.id
        LEFT JOIN product_batches pb ON ssi.batch_id = pb.id
        WHERE ssi.sales_shipment_id = :shipmentId
        ORDER BY ssi.id ASC
        """;

    MapSqlParameterSource params = new MapSqlParameterSource().addValue("shipmentId", shipmentId);
    return jdbcTemplate.query(sql, params, itemDtoRowMapper);
  }

  @Override
  public Optional<SalesShipmentDto> findById(String correlationId, String logKey, long id)
      throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql =
        """
        SELECT shp.*,
               so.so_number,
               w.code AS warehouse_code,
               w.name AS warehouse_name
        FROM sales_shipments shp
        JOIN sales_orders so ON shp.sales_order_id = so.id
        JOIN warehouses w ON shp.warehouse_id = w.id
        WHERE shp.id = :id AND shp.user_id = :userId
        """;

    MapSqlParameterSource params =
        new MapSqlParameterSource().addValue("id", id).addValue("userId", currentUserId);

    try {
      SalesShipmentDto dto = jdbcTemplate.queryForObject(sql, params, shipmentDtoRowMapper);
      return Optional.ofNullable(dto);
    } catch (EmptyResultDataAccessException e) {
      return Optional.empty();
    }
  }
}
