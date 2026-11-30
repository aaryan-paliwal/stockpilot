package com.stockiq.inventory.repository;

import com.stockiq.inventory.dto.SalesShipmentDto;
import com.stockiq.inventory.dto.SalesShipmentItemDto;
import com.stockiq.inventory.entity.SalesShipment;
import com.stockiq.inventory.entity.SalesShipmentItem;
import java.util.List;
import java.util.Optional;

public interface SalesShipmentRepository {

  long saveShipment(String correlationId, String logKey, SalesShipment shipment) throws Exception;

  long saveShipmentItem(String correlationId, String logKey, SalesShipmentItem item) throws Exception;

  List<SalesShipmentDto> findShipmentsBySoId(String correlationId, String logKey, long soId) throws Exception;

  List<SalesShipmentItemDto> findItemsByShipmentId(String correlationId, String logKey, long shipmentId)
      throws Exception;

  Optional<SalesShipmentDto> findById(String correlationId, String logKey, long id) throws Exception;
}
