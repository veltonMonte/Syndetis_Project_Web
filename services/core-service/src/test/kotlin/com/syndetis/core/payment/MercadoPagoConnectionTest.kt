package com.syndetis.core.payment

import com.syndetis.core.security.CurrentUser
import com.syndetis.core.security.StoreAccessGuard
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertNotEquals
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.mockito.ArgumentMatchers.any
import org.mockito.ArgumentMatchers.anyString
import org.mockito.ArgumentMatchers.contains
import org.mockito.Mockito.mock
import org.mockito.Mockito.never
import org.mockito.Mockito.verify
import org.mockito.Mockito.`when`
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.jdbc.core.RowMapper
import org.springframework.transaction.support.TransactionCallback
import org.springframework.transaction.support.TransactionTemplate
import java.math.BigDecimal
import java.sql.ResultSet
import java.sql.Timestamp
import java.time.Duration
import java.time.Instant
import java.util.Base64
import java.util.UUID

class MercadoPagoConnectionTest {
    @Test
    fun `merchant tokens are encrypted at rest and tampering is detected`() {
        val cipher = TokenCipher("test-key")
        val stored = cipher.encrypt("APP_USR-seller-token")
        assertTrue(stored.startsWith("v1:"))
        assertFalse(stored.contains("APP_USR"))
        assertNotEquals(stored, cipher.encrypt("APP_USR-seller-token"), "every value gets its own nonce")
        assertEquals("APP_USR-seller-token", cipher.decrypt(stored))

        val bytes = Base64.getDecoder().decode(stored.removePrefix("v1:"))
        bytes[bytes.size - 1] = (bytes[bytes.size - 1].toInt() xor 1).toByte()
        assertThrows<Exception> { cipher.decrypt("v1:" + Base64.getEncoder().encodeToString(bytes)) }
        assertThrows<Exception> { TokenCipher("other-key").decrypt(stored) }
    }

    @Test
    fun `a connected store is paid into its own account`() {
        val orderId = UUID.randomUUID()
        val storeId = UUID.randomUUID()
        val request = PaymentCheckoutRequest(orderId, UUID.randomUUID(), BigDecimal("59.90"), "buyer@example.test", Instant.now().plusSeconds(600))
        val store = mock(PaymentCheckoutStore::class.java)
        val accounts = mock(MercadoPagoAccountService::class.java)
        `when`(store.claim(orderId)).thenReturn(CheckoutClaim(request, storeId))
        `when`(accounts.accessTokenFor(storeId)).thenReturn("APP_USR-seller")
        val sent = mutableListOf<PaymentCheckoutRequest>()
        val gateway = object : PaymentGateway {
            override fun createCheckout(request: PaymentCheckoutRequest): PaymentCheckoutResponse {
                sent += request
                return PaymentCheckoutResponse("pref", "https://www.mercadopago.com.br/checkout/pref")
            }
            override fun findPayments(orderId: UUID, sellerAccessToken: String?) = emptyList<PaymentNotification>()
        }
        val response = PaymentCheckoutResponse("pref", "https://www.mercadopago.com.br/checkout/pref")
        `when`(store.complete(request, response)).thenReturn(response)

        PaymentCheckoutService(store, gateway, mock(PaymentNotificationService::class.java), accounts).create(orderId)
        assertEquals("APP_USR-seller", sent.single().sellerAccessToken)
        // The token never shows up in logs through the request's text form.
        assertFalse(sent.single().toString().contains("APP_USR"))
    }

    @Test
    fun `a merchant account never prints its tokens`() {
        val account = MercadoPagoAccount("APP_USR-access", "TG-refresh", null, "987654", "LOJA", false, 100)
        assertFalse(account.toString().contains("APP_USR") || account.toString().contains("TG-"))
    }

    @Test
    fun `blank payment token key is rejected at startup`() {
        assertThrows<IllegalArgumentException> { TokenCipher("   ") }
    }

    @Test
    fun `concurrent refresh skips external call when another worker renewed the token before lock acquisition`() {
        val storeId = UUID.randomUUID()
        val cipher = TokenCipher("test-key")
        val expiringEnc = cipher.encrypt("APP_USR-old")
        val freshEnc = cipher.encrypt("APP_USR-renewed-by-peer")
        val refreshEnc = cipher.encrypt("TG-refresh-old")

        val jdbc = mock(JdbcTemplate::class.java)
        val hub = mock(MercadoPagoOAuthClient::class.java)
        val transactions = object : TransactionTemplate() {
            override fun <T> execute(action: TransactionCallback<T>): T = action.doInTransaction(mock())
        }

        fun rs(accessEnc: String, expiresAt: Instant): ResultSet {
            val resultSet = mock(ResultSet::class.java)
            `when`(resultSet.getString("access_token_enc")).thenReturn(accessEnc)
            `when`(resultSet.getString("refresh_token_enc")).thenReturn(refreshEnc)
            `when`(resultSet.getTimestamp("expires_at")).thenReturn(Timestamp.from(expiresAt))
            return resultSet
        }

        val expiringAt = Instant.now().plus(Duration.ofDays(1))
        val freshAt = Instant.now().plus(Duration.ofDays(180))

        // First read (unlocked) sees expiring token; second read (FOR UPDATE) sees token already renewed by peer.
        `when`(jdbc.query(anyString(), any<RowMapper<Any>>(), any())).thenAnswer { inv ->
            val sql = inv.getArgument<String>(0)
            @Suppress("UNCHECKED_CAST")
            val mapper = inv.getArgument<RowMapper<Any>>(1)
            if (sql.contains("FOR UPDATE")) listOf(mapper.mapRow(rs(freshEnc, freshAt), 0))
            else listOf(mapper.mapRow(rs(expiringEnc, expiringAt), 0))
        }

        val service = MercadoPagoAccountService(jdbc, cipher, hub, mock(StoreAccessGuard::class.java), mock(CurrentUser::class.java), transactions)
        val token = service.accessTokenFor(storeId)

        assertEquals("APP_USR-renewed-by-peer", token)
        verify(hub, never()).refresh(anyString())
        verify(jdbc).query(contains("FOR UPDATE"), any<RowMapper<Any>>(), any())
    }
}
