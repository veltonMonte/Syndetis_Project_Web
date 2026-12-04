package com.syndetis.auth.security

import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertNotNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import org.springframework.mock.web.MockHttpServletRequest
import org.springframework.security.oauth2.client.registration.ClientRegistration
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository
import org.springframework.security.oauth2.core.AuthorizationGrantType
import org.springframework.security.oauth2.core.ClientAuthenticationMethod
import org.springframework.security.oauth2.core.endpoint.PkceParameterNames

class OAuthAuthorizationRequestsTest {
    private fun registration(id: String, authorizationUri: String) = ClientRegistration.withRegistrationId(id)
        .clientId("client-$id").clientSecret("secret")
        .clientAuthenticationMethod(ClientAuthenticationMethod.CLIENT_SECRET_POST)
        .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
        .redirectUri("{baseUrl}/login/oauth2/code/{registrationId}")
        .authorizationUri(authorizationUri).tokenUri("https://example.test/token")
        .userInfoUri("https://example.test/me").userNameAttributeName("id").build()

    private val resolver = oauthAuthorizationRequests(InMemoryClientRegistrationRepository(
        registration("mercadopago", "https://auth.mercadopago.com/authorization"),
        registration("github", "https://github.com/login/oauth/authorize"),
    ))

    private fun resolve(id: String) = resolver.resolve(MockHttpServletRequest("GET", "/oauth2/authorization/$id").apply {
        servletPath = "/oauth2/authorization/$id"
    })

    @Test
    fun `Mercado Pago gets platform_id and PKCE`() {
        val request = resolve("mercadopago")!!
        assertEquals("mp", request.additionalParameters["platform_id"])
        assertEquals("S256", request.additionalParameters[PkceParameterNames.CODE_CHALLENGE_METHOD])
        assertNotNull(request.attributes[PkceParameterNames.CODE_VERIFIER])
        assertTrue(request.authorizationRequestUri.startsWith("https://auth.mercadopago.com/authorization?"))
        assertTrue(request.authorizationRequestUri.contains("platform_id=mp"))
    }

    @Test
    fun `platform_id goes only to Mercado Pago`() {
        val request = resolve("github")!!
        assertFalse(request.additionalParameters.containsKey("platform_id"))
    }
}
