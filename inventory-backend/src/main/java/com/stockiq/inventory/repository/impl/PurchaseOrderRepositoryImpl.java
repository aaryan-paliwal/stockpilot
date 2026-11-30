package com.stockiq.inventory.repository.impl;

import com.stockiq.inventory.common.util.ActivityLog;
import com.stockiq.inventory.common.util.SecurityUtils;
import com.stockiq.inventory.dto.PurchaseOrderDto;
import com.stockiq.inventory.dto.PurchaseOrderItemDto;
import com.stockiq.inventory.entity.PurchaseOrder;
import com.stockiq.inventory.entity.PurchaseOrderItem;
import com.stockiq.inventory.repository.PurchaseOrderRepository;
import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class PurchaseOrderRepositoryImpl implements PurchaseOrderRepository {

  private static final String REPO_IMPL = "purchase_order_repository_impl";
  private static final String INIT_LOG = "init_log";

  private final NamedParameterJdbcTemplate jdbcTemplate;

  public PurchaseOrderRepositoryImpl(NamedParameterJdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  private final RowMapper<PurchaseOrder> poRowMapper =
      (rs, rowNum) ->
          PurchaseOrder.builder()
              .id(rs.getLong("id"))
              .userId(readNullableLong(rs, "user_id"))
              .poNumber(rs.getString("po_number"))
              .supplierId(rs.getLong("supplier_id"))
              .destinationWarehouseId(rs.getLong("destination_warehouse_id"))
              .status(rs.getString("status"))
              .totalAmount(rs.getBigDecimal("total_amount"))
              .expectedDeliveryDate(
                  rs.getDate("expected_delivery_date") != null
                      ? rs.getDate("expected_delivery_date").toLocalDate()
                      : null)
              .notes(rs.getString("notes"))
              .createdBy(rs.getString("created_by"))
              .issuedAt(rs.getTimestamp("issued_at"))
              .completedAt(rs.getTimestamp("completed_at"))
              .createdAt(rs.getTimestamp("created_at"))
              .updatedAt(rs.getTimestamp("updated_at"))
              .build();

  private final RowMapper<PurchaseOrderDto> poDtoRowMapper =
      (rs, rowNum) ->
          PurchaseOrderDto.builder()
              .id(rs.getLong("id"))
              .poNumber(rs.getString("po_number"))
              .supplierId(rs.getLong("supplier_id"))
              .supplierName(rs.getString("supplier_name"))
              .destinationWarehouseId(rs.getLong("destination_warehouse_id"))
              .destinationWarehouseCode(rs.getString("warehouse_code"))
              .destinationWarehouseName(rs.getString("warehouse_name"))
              .status(rs.getString("status"))
              .totalAmount(rs.getBigDecimal("total_amount"))
              .expectedDeliveryDate(
                  rs.getDate("expected_delivery_date") != null
                      ? rs.getDate("expected_delivery_date").toLocalDate()
                      : null)
              .notes(rs.getString("notes"))
              .createdBy(rs.getString("created_by"))
              .issuedAt(rs.getTimestamp("issued_at"))
              .completedAt(rs.getTimestamp("completed_at"))
              .createdAt(rs.getTimestamp("created_at"))
              .updatedAt(rs.getTimestamp("updated_at"))
              .build();

  private final RowMapper<PurchaseOrderItem> poiRowMapper =
      (rs, rowNum) ->
          PurchaseOrderItem.builder()
              .id(rs.getLong("id"))
              .purchaseOrderId(rs.getLong("purchase_order_id"))
              .userId(readNullableLong(rs, "user_id"))
              .productId(rs.getLong("product_id"))
              .orderedQty(rs.getInt("ordered_qty"))
              .receivedQty(rs.getInt("received_qty"))
              .unitCost(rs.getBigDecimal("unit_cost"))
              .totalCost(rs.getBigDecimal("total_cost"))
              .createdAt(rs.getTimestamp("created_at"))
              .updatedAt(rs.getTimestamp("updated_at"))
              .build();

  private final RowMapper<PurchaseOrderItemDto> poiDtoRowMapper =
      (rs, rowNum) ->
          PurchaseOrderItemDto.builder()
              .id(rs.getLong("id"))
              .purchaseOrderId(rs.getLong("purchase_order_id"))
              .productId(rs.getLong("product_id"))
              .productName(rs.getString("product_name"))
              .productSku(rs.getString("product_sku"))
              .productUom(rs.getString("product_uom") != null ? rs.getString("product_uom") : "PCS")
              .orderedQty(rs.getInt("ordered_qty"))
              .receivedQty(rs.getInt("received_qty"))
              .unitCost(rs.getBigDecimal("unit_cost"))
              .totalCost(rs.getBigDecimal("total_cost"))
              .build();

  private static Long readNullableLong(ResultSet rs, String column) throws SQLException {
    long value = rs.getLong(column);
    return rs.wasNull() ? null : value;
  }

  @Override
  public long save(String correlationId, String logKey, PurchaseOrder po) throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql =
        """
        INSERT INTO purchase_orders (
            user_id, po_number, supplier_id, destination_warehouse_id,
            status, total_amount, expected_delivery_date, notes,
            created_by, issued_at, completed_at
        ) VALUES (
            :userId, :poNumber, :supplierId, :destWarehouseId,
            :status, :totalAmount, :expectedDeliveryDate, :notes,
            :createdBy, :issuedAt, :completedAt
        )
        RETURNING id
        """;

    MapSqlParameterSource params =
        new MapSqlParameterSource()
            .addValue("userId", currentUserId)
            .addValue("poNumber", po.getPoNumber())
            .addValue("supplierId", po.getSupplierId())
            .addValue("destWarehouseId", po.getDestinationWarehouseId())
            .addValue("status", po.getStatus() != null ? po.getStatus() : "DRAFT")
            .addValue("totalAmount", po.getTotalAmount() != null ? po.getTotalAmount() : BigDecimal.ZERO)
            .addValue(
                "expectedDeliveryDate",
                po.getExpectedDeliveryDate() != null
                    ? java.sql.Date.valueOf(po.getExpectedDeliveryDate())
                    : null)
            .addValue("notes", po.getNotes())
            .addValue("createdBy", po.getCreatedBy() != null ? po.getCreatedBy() : String.valueOf(currentUserId))
            .addValue("issuedAt", po.getIssuedAt())
            .addValue("completedAt", po.getCompletedAt());

    Long id = jdbcTemplate.queryForObject(sql, params, Long.class);
    return id != null ? id : 0L;
  }

  @Override
  public int update(String correlationId, String logKey, PurchaseOrder po) throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql =
        """
        UPDATE purchase_orders
        SET supplier_id = :supplierId,
            destination_warehouse_id = :destWarehouseId,
            status = :status,
            total_amount = :totalAmount,
            expected_delivery_date = :expectedDeliveryDate,
            notes = :notes,
            issued_at = :issuedAt,
            completed_at = :completedAt,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = :id AND user_id = :userId
        """;

    MapSqlParameterSource params =
        new MapSqlParameterSource()
            .addValue("id", po.getId())
            .addValue("userId", currentUserId)
            .addValue("supplierId", po.getSupplierId())
            .addValue("destWarehouseId", po.getDestinationWarehouseId())
            .addValue("status", po.getStatus())
            .addValue("totalAmount", po.getTotalAmount())
            .addValue(
                "expectedDeliveryDate",
                po.getExpectedDeliveryDate() != null
                    ? java.sql.Date.valueOf(po.getExpectedDeliveryDate())
                    : null)
            .addValue("notes", po.getNotes())
            .addValue("issuedAt", po.getIssuedAt())
            .addValue("completedAt", po.getCompletedAt());

    return jdbcTemplate.update(sql, params);
  }

  @Override
  public Optional<PurchaseOrder> findById(String correlationId, String logKey, long id)
      throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql = "SELECT * FROM purchase_orders WHERE id = :id AND user_id = :userId";
    MapSqlParameterSource params =
        new MapSqlParameterSource().addValue("id", id).addValue("userId", currentUserId);

    try {
      PurchaseOrder po = jdbcTemplate.queryForObject(sql, params, poRowMapper);
      return Optional.ofNullable(po);
    } catch (EmptyResultDataAccessException e) {
      return Optional.empty();
    }
  }

  @Override
  public Optional<PurchaseOrder> findByIdForUpdate(String correlationId, String logKey, long id)
      throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql =
        "SELECT * FROM purchase_orders WHERE id = :id AND user_id = :userId FOR UPDATE";
    MapSqlParameterSource params =
        new MapSqlParameterSource().addValue("id", id).addValue("userId", currentUserId);

    try {
      PurchaseOrder po = jdbcTemplate.queryForObject(sql, params, poRowMapper);
      return Optional.ofNullable(po);
    } catch (EmptyResultDataAccessException e) {
      return Optional.empty();
    }
  }

  @Override
  public Optional<PurchaseOrderDto> findDtoById(String correlationId, String logKey, long id)
      throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql =
        """
        SELECT po.*,
               s.name AS supplier_name,
               w.code AS warehouse_code,
               w.name AS warehouse_name
        FROM purchase_orders po
        LEFT JOIN suppliers s ON po.supplier_id = s.id
        LEFT JOIN warehouses w ON po.destination_warehouse_id = w.id
        WHERE po.id = :id AND po.user_id = :userId
        """;

    MapSqlParameterSource params =
        new MapSqlParameterSource().addValue("id", id).addValue("userId", currentUserId);

    try {
      PurchaseOrderDto dto = jdbcTemplate.queryForObject(sql, params, poDtoRowMapper);
      return Optional.ofNullable(dto);
    } catch (EmptyResultDataAccessException e) {
      return Optional.empty();
    }
  }

  @Override
  public List<PurchaseOrderDto> findAll(
      String correlationId,
      String logKey,
      String status,
      Long supplierId,
      Long warehouseId,
      int page,
      int size)
      throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    StringBuilder sql =
        new StringBuilder(
            """
            SELECT po.*,
                   s.name AS supplier_name,
                   w.code AS warehouse_code,
                   w.name AS warehouse_name
            FROM purchase_orders po
            LEFT JOIN suppliers s ON po.supplier_id = s.id
            LEFT JOIN warehouses w ON po.destination_warehouse_id = w.id
            WHERE po.user_id = :userId
            """);

    MapSqlParameterSource params =
        new MapSqlParameterSource()
            .addValue("userId", currentUserId)
            .addValue("limit", size)
            .addValue("offset", page * size);

    if (status != null && !status.trim().isEmpty() && !"ALL".equalsIgnoreCase(status.trim())) {
      sql.append(" AND po.status = :status");
      params.addValue("status", status.trim().toUpperCase());
    }
    if (supplierId != null && supplierId > 0) {
      sql.append(" AND po.supplier_id = :supplierId");
      params.addValue("supplierId", supplierId);
    }
    if (warehouseId != null && warehouseId > 0) {
      sql.append(" AND po.destination_warehouse_id = :warehouseId");
      params.addValue("warehouseId", warehouseId);
    }

    sql.append(" ORDER BY po.id DESC LIMIT :limit OFFSET :offset");

    return jdbcTemplate.query(sql.toString(), params, poDtoRowMapper);
  }

  @Override
  public long countAll(
      String correlationId, String logKey, String status, Long supplierId, Long warehouseId)
      throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    StringBuilder sql =
        new StringBuilder("SELECT COUNT(*) FROM purchase_orders WHERE user_id = :userId");
    MapSqlParameterSource params = new MapSqlParameterSource().addValue("userId", currentUserId);

    if (status != null && !status.trim().isEmpty() && !"ALL".equalsIgnoreCase(status.trim())) {
      sql.append(" AND status = :status");
      params.addValue("status", status.trim().toUpperCase());
    }
    if (supplierId != null && supplierId > 0) {
      sql.append(" AND supplier_id = :supplierId");
      params.addValue("supplierId", supplierId);
    }
    if (warehouseId != null && warehouseId > 0) {
      sql.append(" AND destination_warehouse_id = :warehouseId");
      params.addValue("warehouseId", warehouseId);
    }

    Long count = jdbcTemplate.queryForObject(sql.toString(), params, Long.class);
    return count != null ? count : 0L;
  }

  @Override
  public long saveItem(String correlationId, String logKey, PurchaseOrderItem item)
      throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql =
        """
        INSERT INTO purchase_order_items (
            purchase_order_id, user_id, product_id,
            ordered_qty, received_qty, unit_cost, total_cost
        ) VALUES (
            :purchaseOrderId, :userId, :productId,
            :orderedQty, :receivedQty, :unitCost, :totalCost
        )
        RETURNING id
        """;

    MapSqlParameterSource params =
        new MapSqlParameterSource()
            .addValue("purchaseOrderId", item.getPurchaseOrderId())
            .addValue("userId", currentUserId)
            .addValue("productId", item.getProductId())
            .addValue("orderedQty", item.getOrderedQty())
            .addValue("receivedQty", item.getReceivedQty())
            .addValue("unitCost", item.getUnitCost())
            .addValue("totalCost", item.getTotalCost());

    Long id = jdbcTemplate.queryForObject(sql, params, Long.class);
    return id != null ? id : 0L;
  }

  @Override
  public int updateItem(String correlationId, String logKey, PurchaseOrderItem item)
      throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql =
        """
        UPDATE purchase_order_items
        SET received_qty = :receivedQty,
            ordered_qty = :orderedQty,
            unit_cost = :unitCost,
            total_cost = :totalCost,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = :id AND user_id = :userId
        """;

    MapSqlParameterSource params =
        new MapSqlParameterSource()
            .addValue("id", item.getId())
            .addValue("userId", currentUserId)
            .addValue("receivedQty", item.getReceivedQty())
            .addValue("orderedQty", item.getOrderedQty())
            .addValue("unitCost", item.getUnitCost())
            .addValue("totalCost", item.getTotalCost());

    return jdbcTemplate.update(sql, params);
  }

  @Override
  public Optional<PurchaseOrderItem> findItemById(
      String correlationId, String logKey, long itemId) throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql =
        "SELECT * FROM purchase_order_items WHERE id = :id AND user_id = :userId";
    MapSqlParameterSource params =
        new MapSqlParameterSource().addValue("id", itemId).addValue("userId", currentUserId);

    try {
      PurchaseOrderItem item = jdbcTemplate.queryForObject(sql, params, poiRowMapper);
      return Optional.ofNullable(item);
    } catch (EmptyResultDataAccessException e) {
      return Optional.empty();
    }
  }

  @Override
  public Optional<PurchaseOrderItem> findItemByIdForUpdate(
      String correlationId, String logKey, long itemId) throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql =
        "SELECT * FROM purchase_order_items WHERE id = :id AND user_id = :userId FOR UPDATE";
    MapSqlParameterSource params =
        new MapSqlParameterSource().addValue("id", itemId).addValue("userId", currentUserId);

    try {
      PurchaseOrderItem item = jdbcTemplate.queryForObject(sql, params, poiRowMapper);
      return Optional.ofNullable(item);
    } catch (EmptyResultDataAccessException e) {
      return Optional.empty();
    }
  }

  @Override
  public List<PurchaseOrderItemDto> findItemsByPoId(
      String correlationId, String logKey, long poId) throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql =
        """
        SELECT poi.*,
               p.name AS product_name,
               p.sku AS product_sku,
               p.uom AS product_uom
        FROM purchase_order_items poi
        JOIN products p ON poi.product_id = p.id
        WHERE poi.purchase_order_id = :poId AND poi.user_id = :userId
        ORDER BY poi.id ASC
        """;

    MapSqlParameterSource params =
        new MapSqlParameterSource().addValue("poId", poId).addValue("userId", currentUserId);

    return jdbcTemplate.query(sql, params, poiDtoRowMapper);
  }
}
