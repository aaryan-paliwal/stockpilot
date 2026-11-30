package com.stockiq.inventory.repository.impl;

import com.stockiq.inventory.common.util.ActivityLog;
import com.stockiq.inventory.common.util.SecurityUtils;
import com.stockiq.inventory.dto.SalesOrderDto;
import com.stockiq.inventory.dto.SalesOrderItemDto;
import com.stockiq.inventory.entity.SalesOrder;
import com.stockiq.inventory.entity.SalesOrderItem;
import com.stockiq.inventory.repository.SalesOrderRepository;
import java.math.BigDecimal;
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
public class SalesOrderRepositoryImpl implements SalesOrderRepository {

  private static final String REPO_IMPL = "sales_order_repository_impl";
  private static final String INIT_LOG = "init_log";

  private final NamedParameterJdbcTemplate jdbcTemplate;

  public SalesOrderRepositoryImpl(NamedParameterJdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  private final RowMapper<SalesOrder> soRowMapper =
      (rs, rowNum) ->
          SalesOrder.builder()
              .id(rs.getLong("id"))
              .userId(readNullableLong(rs, "user_id"))
              .soNumber(rs.getString("so_number"))
              .customerName(rs.getString("customer_name"))
              .customerEmail(rs.getString("customer_email"))
              .customerPhone(rs.getString("customer_phone"))
              .shippingAddress(rs.getString("shipping_address"))
              .warehouseId(rs.getLong("warehouse_id"))
              .status(rs.getString("status"))
              .totalAmount(rs.getBigDecimal("total_amount"))
              .orderDate(
                  rs.getDate("order_date") != null
                      ? rs.getDate("order_date").toLocalDate()
                      : null)
              .expectedShipDate(
                  rs.getDate("expected_ship_date") != null
                      ? rs.getDate("expected_ship_date").toLocalDate()
                      : null)
              .notes(rs.getString("notes"))
              .createdBy(rs.getString("created_by"))
              .confirmedAt(rs.getTimestamp("confirmed_at"))
              .completedAt(rs.getTimestamp("completed_at"))
              .createdAt(rs.getTimestamp("created_at"))
              .updatedAt(rs.getTimestamp("updated_at"))
              .build();

  private final RowMapper<SalesOrderDto> soDtoRowMapper =
      (rs, rowNum) ->
          SalesOrderDto.builder()
              .id(rs.getLong("id"))
              .soNumber(rs.getString("so_number"))
              .customerName(rs.getString("customer_name"))
              .customerEmail(rs.getString("customer_email"))
              .customerPhone(rs.getString("customer_phone"))
              .shippingAddress(rs.getString("shipping_address"))
              .warehouseId(rs.getLong("warehouse_id"))
              .warehouseCode(rs.getString("warehouse_code"))
              .warehouseName(rs.getString("warehouse_name"))
              .status(rs.getString("status"))
              .totalAmount(rs.getBigDecimal("total_amount"))
              .orderDate(
                  rs.getDate("order_date") != null
                      ? rs.getDate("order_date").toString()
                      : null)
              .expectedShipDate(
                  rs.getDate("expected_ship_date") != null
                      ? rs.getDate("expected_ship_date").toString()
                      : null)
              .notes(rs.getString("notes"))
              .createdBy(rs.getString("created_by"))
              .confirmedAt(
                  rs.getTimestamp("confirmed_at") != null
                      ? rs.getTimestamp("confirmed_at").toString()
                      : null)
              .completedAt(
                  rs.getTimestamp("completed_at") != null
                      ? rs.getTimestamp("completed_at").toString()
                      : null)
              .createdAt(
                  rs.getTimestamp("created_at") != null
                      ? rs.getTimestamp("created_at").toString()
                      : null)
              .updatedAt(
                  rs.getTimestamp("updated_at") != null
                      ? rs.getTimestamp("updated_at").toString()
                      : null)
              .itemsCount(rs.getInt("items_count"))
              .totalOrderedQty(rs.getInt("total_ordered_qty"))
              .totalReservedQty(rs.getInt("total_reserved_qty"))
              .totalShippedQty(rs.getInt("total_shipped_qty"))
              .build();

  private final RowMapper<SalesOrderItem> soiRowMapper =
      (rs, rowNum) ->
          SalesOrderItem.builder()
              .id(rs.getLong("id"))
              .salesOrderId(rs.getLong("sales_order_id"))
              .userId(readNullableLong(rs, "user_id"))
              .productId(rs.getLong("product_id"))
              .orderedQty(rs.getInt("ordered_qty"))
              .reservedQty(rs.getInt("reserved_qty"))
              .shippedQty(rs.getInt("shipped_qty"))
              .unitPrice(rs.getBigDecimal("unit_price"))
              .totalPrice(rs.getBigDecimal("total_price"))
              .createdAt(rs.getTimestamp("created_at"))
              .updatedAt(rs.getTimestamp("updated_at"))
              .build();

  private final RowMapper<SalesOrderItemDto> soiDtoRowMapper =
      (rs, rowNum) -> {
        int ordered = rs.getInt("ordered_qty");
        int shipped = rs.getInt("shipped_qty");
        return SalesOrderItemDto.builder()
            .id(rs.getLong("id"))
            .salesOrderId(rs.getLong("sales_order_id"))
            .productId(rs.getLong("product_id"))
            .productName(rs.getString("product_name"))
            .productSku(rs.getString("product_sku"))
            .orderedQty(ordered)
            .reservedQty(rs.getInt("reserved_qty"))
            .shippedQty(shipped)
            .remainingQty(Math.max(0, ordered - shipped))
            .unitPrice(rs.getBigDecimal("unit_price"))
            .totalPrice(rs.getBigDecimal("total_price"))
            .build();
      };

  private static Long readNullableLong(ResultSet rs, String column) throws SQLException {
    long value = rs.getLong(column);
    return rs.wasNull() ? null : value;
  }

  @Override
  public long save(String correlationId, String logKey, SalesOrder so) throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql =
        """
        INSERT INTO sales_orders (
            user_id, so_number, customer_name, customer_email, customer_phone,
            shipping_address, warehouse_id, status, total_amount, order_date,
            expected_ship_date, notes, created_by, confirmed_at, completed_at
        ) VALUES (
            :userId, :soNumber, :customerName, :customerEmail, :customerPhone,
            :shippingAddress, :warehouseId, :status, :totalAmount, :orderDate,
            :expectedShipDate, :notes, :createdBy, :confirmedAt, :completedAt
        )
        RETURNING id
        """;

    MapSqlParameterSource params =
        new MapSqlParameterSource()
            .addValue("userId", currentUserId)
            .addValue("soNumber", so.getSoNumber())
            .addValue("customerName", so.getCustomerName())
            .addValue("customerEmail", so.getCustomerEmail())
            .addValue("customerPhone", so.getCustomerPhone())
            .addValue("shippingAddress", so.getShippingAddress())
            .addValue("warehouseId", so.getWarehouseId())
            .addValue("status", so.getStatus() != null ? so.getStatus() : "DRAFT")
            .addValue("totalAmount", so.getTotalAmount() != null ? so.getTotalAmount() : BigDecimal.ZERO)
            .addValue(
                "orderDate",
                so.getOrderDate() != null ? java.sql.Date.valueOf(so.getOrderDate()) : java.sql.Date.valueOf(java.time.LocalDate.now()))
            .addValue(
                "expectedShipDate",
                so.getExpectedShipDate() != null
                    ? java.sql.Date.valueOf(so.getExpectedShipDate())
                    : null)
            .addValue("notes", so.getNotes())
            .addValue("createdBy", so.getCreatedBy() != null ? so.getCreatedBy() : String.valueOf(currentUserId))
            .addValue("confirmedAt", so.getConfirmedAt())
            .addValue("completedAt", so.getCompletedAt());

    Long id = jdbcTemplate.queryForObject(sql, params, Long.class);
    return id != null ? id : 0L;
  }

  @Override
  public int update(String correlationId, String logKey, SalesOrder so) throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql =
        """
        UPDATE sales_orders
        SET customer_name = :customerName,
            customer_email = :customerEmail,
            customer_phone = :customerPhone,
            shipping_address = :shippingAddress,
            warehouse_id = :warehouseId,
            status = :status,
            total_amount = :totalAmount,
            expected_ship_date = :expectedShipDate,
            notes = :notes,
            confirmed_at = :confirmedAt,
            completed_at = :completedAt,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = :id AND user_id = :userId
        """;

    MapSqlParameterSource params =
        new MapSqlParameterSource()
            .addValue("id", so.getId())
            .addValue("userId", currentUserId)
            .addValue("customerName", so.getCustomerName())
            .addValue("customerEmail", so.getCustomerEmail())
            .addValue("customerPhone", so.getCustomerPhone())
            .addValue("shippingAddress", so.getShippingAddress())
            .addValue("warehouseId", so.getWarehouseId())
            .addValue("status", so.getStatus())
            .addValue("totalAmount", so.getTotalAmount())
            .addValue(
                "expectedShipDate",
                so.getExpectedShipDate() != null
                    ? java.sql.Date.valueOf(so.getExpectedShipDate())
                    : null)
            .addValue("notes", so.getNotes())
            .addValue("confirmedAt", so.getConfirmedAt())
            .addValue("completedAt", so.getCompletedAt());

    return jdbcTemplate.update(sql, params);
  }

  @Override
  public Optional<SalesOrder> findById(String correlationId, String logKey, long id)
      throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql = "SELECT * FROM sales_orders WHERE id = :id AND user_id = :userId";
    MapSqlParameterSource params =
        new MapSqlParameterSource().addValue("id", id).addValue("userId", currentUserId);

    try {
      SalesOrder so = jdbcTemplate.queryForObject(sql, params, soRowMapper);
      return Optional.ofNullable(so);
    } catch (EmptyResultDataAccessException e) {
      return Optional.empty();
    }
  }

  @Override
  public Optional<SalesOrder> findByIdForUpdate(String correlationId, String logKey, long id)
      throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql =
        "SELECT * FROM sales_orders WHERE id = :id AND user_id = :userId FOR UPDATE";
    MapSqlParameterSource params =
        new MapSqlParameterSource().addValue("id", id).addValue("userId", currentUserId);

    try {
      SalesOrder so = jdbcTemplate.queryForObject(sql, params, soRowMapper);
      return Optional.ofNullable(so);
    } catch (EmptyResultDataAccessException e) {
      return Optional.empty();
    }
  }

  @Override
  public Optional<SalesOrderDto> findDtoById(String correlationId, String logKey, long id)
      throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql =
        """
        SELECT so.*,
               w.code AS warehouse_code,
               w.name AS warehouse_name,
               COALESCE((SELECT COUNT(*) FROM sales_order_items WHERE sales_order_id = so.id), 0) AS items_count,
               COALESCE((SELECT SUM(ordered_qty) FROM sales_order_items WHERE sales_order_id = so.id), 0) AS total_ordered_qty,
               COALESCE((SELECT SUM(reserved_qty) FROM sales_order_items WHERE sales_order_id = so.id), 0) AS total_reserved_qty,
               COALESCE((SELECT SUM(shipped_qty) FROM sales_order_items WHERE sales_order_id = so.id), 0) AS total_shipped_qty
        FROM sales_orders so
        LEFT JOIN warehouses w ON so.warehouse_id = w.id
        WHERE so.id = :id AND so.user_id = :userId
        """;

    MapSqlParameterSource params =
        new MapSqlParameterSource().addValue("id", id).addValue("userId", currentUserId);

    try {
      SalesOrderDto dto = jdbcTemplate.queryForObject(sql, params, soDtoRowMapper);
      return Optional.ofNullable(dto);
    } catch (EmptyResultDataAccessException e) {
      return Optional.empty();
    }
  }

  @Override
  public List<SalesOrderDto> findAll(
      String correlationId,
      String logKey,
      String status,
      Long warehouseId,
      String search,
      int page,
      int size)
      throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    StringBuilder sql =
        new StringBuilder(
            """
            SELECT so.*,
                   w.code AS warehouse_code,
                   w.name AS warehouse_name,
                   COALESCE((SELECT COUNT(*) FROM sales_order_items WHERE sales_order_id = so.id), 0) AS items_count,
                   COALESCE((SELECT SUM(ordered_qty) FROM sales_order_items WHERE sales_order_id = so.id), 0) AS total_ordered_qty,
                   COALESCE((SELECT SUM(reserved_qty) FROM sales_order_items WHERE sales_order_id = so.id), 0) AS total_reserved_qty,
                   COALESCE((SELECT SUM(shipped_qty) FROM sales_order_items WHERE sales_order_id = so.id), 0) AS total_shipped_qty
            FROM sales_orders so
            LEFT JOIN warehouses w ON so.warehouse_id = w.id
            WHERE so.user_id = :userId
            """);

    MapSqlParameterSource params = new MapSqlParameterSource().addValue("userId", currentUserId);

    if (status != null && !status.trim().isEmpty() && !"ALL".equalsIgnoreCase(status.trim())) {
      sql.append(" AND so.status = :status");
      params.addValue("status", status.trim().toUpperCase());
    }

    if (warehouseId != null && warehouseId > 0) {
      sql.append(" AND so.warehouse_id = :warehouseId");
      params.addValue("warehouseId", warehouseId);
    }

    if (search != null && !search.trim().isEmpty()) {
      sql.append(" AND (LOWER(so.so_number) LIKE :search OR LOWER(so.customer_name) LIKE :search)");
      params.addValue("search", "%" + search.trim().toLowerCase() + "%");
    }

    sql.append(" ORDER BY so.id DESC LIMIT :limit OFFSET :offset");
    params.addValue("limit", size > 0 ? size : 20);
    params.addValue("offset", Math.max(0, page) * (size > 0 ? size : 20));

    return jdbcTemplate.query(sql.toString(), params, soDtoRowMapper);
  }

  @Override
  public long countAll(
      String correlationId, String logKey, String status, Long warehouseId, String search)
      throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    StringBuilder sql =
        new StringBuilder("SELECT COUNT(*) FROM sales_orders so WHERE so.user_id = :userId");
    MapSqlParameterSource params = new MapSqlParameterSource().addValue("userId", currentUserId);

    if (status != null && !status.trim().isEmpty() && !"ALL".equalsIgnoreCase(status.trim())) {
      sql.append(" AND so.status = :status");
      params.addValue("status", status.trim().toUpperCase());
    }

    if (warehouseId != null && warehouseId > 0) {
      sql.append(" AND so.warehouse_id = :warehouseId");
      params.addValue("warehouseId", warehouseId);
    }

    if (search != null && !search.trim().isEmpty()) {
      sql.append(" AND (LOWER(so.so_number) LIKE :search OR LOWER(so.customer_name) LIKE :search)");
      params.addValue("search", "%" + search.trim().toLowerCase() + "%");
    }

    Long count = jdbcTemplate.queryForObject(sql.toString(), params, Long.class);
    return count != null ? count : 0L;
  }

  @Override
  public long saveItem(String correlationId, String logKey, SalesOrderItem item) throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql =
        """
        INSERT INTO sales_order_items (
            sales_order_id, user_id, product_id, ordered_qty,
            reserved_qty, shipped_qty, unit_price, total_price
        ) VALUES (
            :salesOrderId, :userId, :productId, :orderedQty,
            :reservedQty, :shippedQty, :unitPrice, :totalPrice
        )
        RETURNING id
        """;

    MapSqlParameterSource params =
        new MapSqlParameterSource()
            .addValue("salesOrderId", item.getSalesOrderId())
            .addValue("userId", currentUserId)
            .addValue("productId", item.getProductId())
            .addValue("orderedQty", item.getOrderedQty())
            .addValue("reservedQty", item.getReservedQty())
            .addValue("shippedQty", item.getShippedQty())
            .addValue("unitPrice", item.getUnitPrice())
            .addValue("totalPrice", item.getTotalPrice());

    Long id = jdbcTemplate.queryForObject(sql, params, Long.class);
    return id != null ? id : 0L;
  }

  @Override
  public int updateItem(String correlationId, String logKey, SalesOrderItem item) throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql =
        """
        UPDATE sales_order_items
        SET reserved_qty = :reservedQty,
            shipped_qty = :shippedQty,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = :id AND user_id = :userId
        """;

    MapSqlParameterSource params =
        new MapSqlParameterSource()
            .addValue("id", item.getId())
            .addValue("userId", currentUserId)
            .addValue("reservedQty", item.getReservedQty())
            .addValue("shippedQty", item.getShippedQty());

    return jdbcTemplate.update(sql, params);
  }

  @Override
  public Optional<SalesOrderItem> findItemById(String correlationId, String logKey, long itemId)
      throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql = "SELECT * FROM sales_order_items WHERE id = :id AND user_id = :userId";
    MapSqlParameterSource params =
        new MapSqlParameterSource().addValue("id", itemId).addValue("userId", currentUserId);

    try {
      SalesOrderItem item = jdbcTemplate.queryForObject(sql, params, soiRowMapper);
      return Optional.ofNullable(item);
    } catch (EmptyResultDataAccessException e) {
      return Optional.empty();
    }
  }

  @Override
  public Optional<SalesOrderItem> findItemByIdForUpdate(
      String correlationId, String logKey, long itemId) throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql =
        "SELECT * FROM sales_order_items WHERE id = :id AND user_id = :userId FOR UPDATE";
    MapSqlParameterSource params =
        new MapSqlParameterSource().addValue("id", itemId).addValue("userId", currentUserId);

    try {
      SalesOrderItem item = jdbcTemplate.queryForObject(sql, params, soiRowMapper);
      return Optional.ofNullable(item);
    } catch (EmptyResultDataAccessException e) {
      return Optional.empty();
    }
  }

  @Override
  public List<SalesOrderItemDto> findItemsBySoId(String correlationId, String logKey, long soId)
      throws Exception {
    ActivityLog.logInfo(correlationId, logKey, REPO_IMPL, INIT_LOG);
    Long currentUserId = SecurityUtils.getCurrentUserIdAsLong();

    String sql =
        """
        SELECT soi.*,
               p.name AS product_name,
               p.sku AS product_sku
        FROM sales_order_items soi
        JOIN products p ON soi.product_id = p.id
        WHERE soi.sales_order_id = :soId AND soi.user_id = :userId
        ORDER BY soi.id ASC
        """;

    MapSqlParameterSource params =
        new MapSqlParameterSource().addValue("soId", soId).addValue("userId", currentUserId);

    return jdbcTemplate.query(sql, params, soiDtoRowMapper);
  }
}
