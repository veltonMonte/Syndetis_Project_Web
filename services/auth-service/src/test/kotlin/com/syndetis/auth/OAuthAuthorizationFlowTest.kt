package com.syndetis.auth

import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.testcontainers.service.connection.ServiceConnection
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.test.context.ActiveProfiles
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import org.testcontainers.junit.jupiter.Container
import org.testcontainers.junit.jupiter.Testcontainers
import org.testcontainers.postgresql.PostgreSQLContainer

@SpringBootTest(properties = [
    "GOOGLE_CLIENT_ID=test-google-client",
    "GOOGLE_CLIENT_SECRET=test-google-secret",
    "GITHUB_CLIENT_ID=test-github-client",
    "GITHUB_CLIENT_SECRET=test-github-secret",
    "MERCADOPAGO_LOGIN_CLIENT_ID=test-mp-client",
    "MERCADOPAGO_LOGIN_CLIENT_SECRET=test-mp-secret",
])
@ActiveProfiles("oauth-google", "oauth-github", "oauth-mercadopago")
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class OAuthAuthorizationFlowTest {
    companion object {
        @Container @ServiceConnection val postgres = PostgreSQLContainer("postgres:16-alpine")
    }

    @Autowired private lateinit var mvc: MockMvc
    @Autowired private lateinit var jdbc: JdbcTemplate

    @Test
    fun `Google and GitHub redirects retain OAuth state in shared JDBC sessions`() {
        val google = mvc.perform(get("/oauth2/authorization/google"))
            .andExpect(status().is3xxRedirection).andReturn().response
        assertTrue(google.redirectedUrl!!.startsWith("https://accounts.google.com/"))

        val github = mvc.perform(get("/oauth2/authorization/github"))
            .andExpect(status().is3xxRedirection).andReturn().response
        assertTrue(github.redirectedUrl!!.startsWith("https://github.com/login/oauth/authorize"))

        // Mercado Pago: its own authorization page, platform_id=mp and PKCE; platform_id goes to no one else.
        val mercadoPago = mvc.perform(get("/oauth2/authorization/mercadopago"))
            .andExpect(status().is3xxRedirection).andReturn().response.redirectedUrl!!
        assertTrue(mercadoPago.startsWith("https://auth.mercadopago.com/authorization?"))
        assertTrue("platform_id=mp" in mercadoPago)
        assertTrue("code_challenge_method=S256" in mercadoPago && "code_challenge=" in mercadoPago)
        assertTrue("redirect_uri=http://localhost/login/oauth2/code/mercadopago" in mercadoPago || "redirect_uri=http%3A%2F%2Flocalhost%2Flogin%2Foauth2%2Fcode%2Fmercadopago" in mercadoPago)
        assertTrue("platform_id" !in google.redirectedUrl!!)

        val providers = mvc.perform(get("/api/auth/providers")).andExpect(status().isOk).andReturn().response.contentAsString
        assertTrue(providers.contains("\"mercadopago\""))

        val sessions = jdbc.queryForObject("SELECT COUNT(*) FROM SPRING_SESSION", Int::class.java)
        assertTrue((sessions ?: 0) >= 3)
    }
}
