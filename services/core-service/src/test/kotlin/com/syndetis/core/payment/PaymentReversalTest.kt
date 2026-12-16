package com.syndetis.core.payment

import com.syndetis.core.event.OrderDomainEvent
import com.syndetis.core.exception.ConflictException
import com.syndetis.core.model.entity.Order
import com.syndetis.core.model.entity.OrderItem
import com.syndetis.core.model.entity.OrderStatus
import com.syndetis.core.repository.OrderItemRepository
import com.syndetis.core.repository.OrderRepository
import com.syndetis.core.repository.ProductRepository
import com.syndetis.core.repository.StoreRepository
import com.syndetis.core.security.StoreAccessGuard
import com.syndetis.core.service.BillingAccess
import com.syndetis.core.service.CustomerService
import com.syndetis.core.service.InventoryService
import com.syndetis.core.service.OrderService
import com.syndetis.core.service.OrderStateMachine
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.mockito.ArgumentMatchers.any
import org.mockito.ArgumentMatchers.anyString
import org.mockito.Mockito.mock
import org.mockito.Mockito.never
import org.mockito.Mockito.times
import org.mockito.Mockito.verify
import org.mockito.Mockito.`when`
import org.springframework.context.ApplicationEventPublisher
import org.springframework.jdbc.core.JdbcTemplate
import java.math.BigDecimal
import java.time.Instant
import java.util.UUID

class PaymentReversalTest {

    private fun sampleOrder(status: OrderStatus, review: Boolean = false): Pair<Order, OrderItem> {
        val storeId = UUID.randomUUID()
        val customerId = UUID.randomUUID()
        val productId = UUID.randomUUID()
        val now = Instant.now()
        val order = Order(
            storeId = storeId,
            customerId = customerId,
            idempotencyKey = "idem-${UUID.randomUUID()}",
            requestHash = "hash",
            status = status,
            subtotal = BigDecimal("29.90"),
            shipping = BigDecimal("7.50"),
            total = BigDecimal("37.40"),
            paymentReviewRequired = review,
            expiresAt = now.plusSeconds(1800),
            createdAt = now,
            updatedAt = now,
        )
        val item = OrderItem(
            orderId = order.id,
            productId = productId,
            productName = "Vela",
            unitPrice = BigDecimal("29.90"),
            quantity = 2,
        )
        return order to item
    }

    @Test
    fun `refunded webhook on unshipped PAID order auto-cancels, restores stock once, and is idempotent`() {
        val (order, item) = sampleOrder(OrderStatus.PAID)
        val orders = mock(OrderRepository::class.java)
        val items = mock(OrderItemRepository::class.java)
        val inventory = mock(InventoryService::class.java)
        val events = mock(ApplicationEventPublisher::class.java)
        val jdbc = mock(JdbcTemplate::class.java)

        `when`(orders.lockById(order.id)).thenReturn(order)
        `when`(items.findAllByOrderId(order.id)).thenReturn(listOf(item))
        `when`(jdbc.queryForList("SELECT payment_id FROM payment_receipts WHERE order_id = ? AND status = 'approved'", order.id))
            .thenReturn(listOf(mapOf("payment_id" to "901")), emptyList())
        `when`(jdbc.queryForList("SELECT order_id FROM payment_receipts WHERE payment_id = ?", "901"))
            .thenReturn(listOf(mapOf("order_id" to order.id.toString())))

        val service = PaymentNotificationService(orders, items, inventory, events, jdbc, sandbox = true)
        val notification = PaymentNotification("901", order.id, "refunded", BigDecimal("37.40"), "BRL", liveMode = false)

        service.receive(notification)
        assertEquals(OrderStatus.CANCELED, order.status)
        assertFalse(order.paymentReviewRequired)
        verify(inventory, times(1)).restore(mapOf(item.productId to 2), order.id)
        verify(events, times(1)).publishEvent(
            OrderDomainEvent(order.id, order.storeId, order.customerId, order.total, "order.canceled")
        )

        // Duplicate webhook must be a clean idempotent no-op (never restore stock twice).
        service.receive(notification)
        assertEquals(OrderStatus.CANCELED, order.status)
        assertFalse(order.paymentReviewRequired)
        verify(inventory, times(1)).restore(mapOf(item.productId to 2), order.id)
    }

    @Test
    fun `charged_back webhook on SHIPPED order flags review instead of canceling or restoring stock`() {
        val (order, item) = sampleOrder(OrderStatus.SHIPPED)
        val orders = mock(OrderRepository::class.java)
        val items = mock(OrderItemRepository::class.java)
        val inventory = mock(InventoryService::class.java)
        val events = mock(ApplicationEventPublisher::class.java)
        val jdbc = mock(JdbcTemplate::class.java)

        `when`(orders.lockById(order.id)).thenReturn(order)
        `when`(jdbc.queryForList("SELECT payment_id FROM payment_receipts WHERE order_id = ? AND status = 'approved'", order.id))
            .thenReturn(listOf(mapOf("payment_id" to "902")))
        `when`(jdbc.queryForList("SELECT order_id FROM payment_receipts WHERE payment_id = ?", "902"))
            .thenReturn(listOf(mapOf("order_id" to order.id.toString())))

        val service = PaymentNotificationService(orders, items, inventory, events, jdbc, sandbox = true)
        service.receive(PaymentNotification("902", order.id, "charged_back", BigDecimal("37.40"), "BRL", liveMode = false))

        assertEquals(OrderStatus.SHIPPED, order.status)
        assertTrue(order.paymentReviewRequired)
        verify(inventory, never()).restore(mapOf(item.productId to 2), order.id)
        verify(events, never()).publishEvent(any<Any>())
    }

    @Test
    fun `seller can cancel PAID order flagged for review while normal PAID order remains protected`() {
        val (flaggedOrder, flaggedItem) = sampleOrder(OrderStatus.PAID, review = true)
        val (normalOrder, _) = sampleOrder(OrderStatus.PAID, review = false)
        val orders = mock(OrderRepository::class.java)
        val items = mock(OrderItemRepository::class.java)
        val inventory = mock(InventoryService::class.java)
        val events = mock(ApplicationEventPublisher::class.java)

        `when`(orders.lockById(flaggedOrder.id)).thenReturn(flaggedOrder)
        `when`(orders.lockById(normalOrder.id)).thenReturn(normalOrder)
        `when`(items.findAllByOrderId(flaggedOrder.id)).thenReturn(listOf(flaggedItem))

        val service = OrderService(
            orders = orders,
            orderItems = items,
            stores = mock(StoreRepository::class.java),
            products = mock(ProductRepository::class.java),
            inventory = inventory,
            customers = mock(CustomerService::class.java),
            access = mock(StoreAccessGuard::class.java),
            billing = mock(BillingAccess::class.java),
            transitions = OrderStateMachine(),
            jdbc = mock(JdbcTemplate::class.java),
            eventPublisher = events,
            reservationTtlMinutes = 30,
            paymentsEnabled = true,
        )

        // Normal PAID order still cannot be canceled manually without provider reversal.
        assertThrows<ConflictException> {
            service.changeStatus(normalOrder.storeId, normalOrder.id, OrderStatus.CANCELED)
        }

        // Flagged PAID order can be canceled by the seller to unblock reconciliation and restore stock.
        val updated = service.changeStatus(flaggedOrder.storeId, flaggedOrder.id, OrderStatus.CANCELED)
        assertEquals(OrderStatus.CANCELED, updated.status)
        assertFalse(updated.paymentReviewRequired)
        verify(inventory, times(1)).restore(mapOf(flaggedItem.productId to 2), flaggedOrder.id)
        verify(events, times(1)).publishEvent(
            OrderDomainEvent(flaggedOrder.id, flaggedOrder.storeId, flaggedOrder.customerId, flaggedOrder.total, "order.canceled")
        )
    }
}
