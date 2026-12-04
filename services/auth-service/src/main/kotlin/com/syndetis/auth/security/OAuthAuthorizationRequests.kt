package com.syndetis.auth.security

import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository
import org.springframework.security.oauth2.client.web.DefaultOAuth2AuthorizationRequestResolver
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestCustomizers
import org.springframework.security.oauth2.core.endpoint.OAuth2ParameterNames

/**
 * Where /oauth2/authorization/{provider} sends the browser. Mercado Pago's authorization page expects
 * platform_id=mp, and its OAuth takes PKCE, as the store-payments connection already does (integration-hub).
 * Google and GitHub requests stay as Spring builds them.
 */
fun oauthAuthorizationRequests(registrations: ClientRegistrationRepository) =
    DefaultOAuth2AuthorizationRequestResolver(registrations, "/oauth2/authorization").apply {
        setAuthorizationRequestCustomizer { builder ->
            var registrationId: Any? = null
            builder.attributes { registrationId = it[OAuth2ParameterNames.REGISTRATION_ID] }
            if (registrationId == "mercadopago") {
                OAuth2AuthorizationRequestCustomizers.withPkce().accept(builder)
                builder.additionalParameters { it["platform_id"] = "mp" }
            }
        }
    }
