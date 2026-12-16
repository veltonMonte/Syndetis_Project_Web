package com.syndetis.auth.service

import com.nimbusds.jose.jwk.JWKSet
import com.nimbusds.jose.jwk.RSAKey
import com.syndetis.auth.model.entity.User
import com.syndetis.auth.model.enum.Role
import io.jsonwebtoken.Claims
import io.jsonwebtoken.JwsHeader
import io.jsonwebtoken.Jwts
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Service
import java.security.interfaces.RSAPublicKey
import java.util.Date

@Service
class JwtService(
    private val rsaKey: RSAKey,
    @Value("\${jwt.expiration:600000}")
    private val expirationMs: Long = 600_000,
    @Value("\${jwt.issuer:http://localhost:8081}")
    val issuer: String = "http://localhost:8081",
    @Value("\${jwt.audience:syndetis}")
    val audience: String = "syndetis",
    jwkSet: JWKSet = JWKSet(rsaKey.toPublicJWK()),
) {
    private val verificationKeys: Map<String, RSAPublicKey> = buildMap {
        for (jwk in jwkSet.keys) {
            if (jwk is RSAKey && !jwk.keyID.isNullOrBlank()) {
                put(jwk.keyID, jwk.toRSAPublicKey())
            }
        }
        if (!rsaKey.keyID.isNullOrBlank()) {
            put(rsaKey.keyID, rsaKey.toRSAPublicKey())
        }
    }

    val expiresInSeconds: Long get() = expirationMs / 1000

    fun generateToken(user: User): String {
        val now = Date()
        val expiry = Date(now.time + expirationMs)

        val builder = Jwts.builder()
            .header()
                .keyId(rsaKey.keyID)
                .and()
            .issuer(issuer)
            .audience().single(audience)
            .subject(user.id.toString())
            .claim("email", user.email)
            .claim("role", user.role.name)
            .issuedAt(now)
            .expiration(expiry)
        // Merchants carry whether the Receita Federal confirmed their store's CNPJ (Verificado Syndetis badge).
        if (user.role == Role.SELLER) builder.claim("doc_verified", user.documentVerified)
        return builder.signWith(rsaKey.toPrivateKey(), Jwts.SIG.RS256).compact()
    }

    fun validateToken(token: String): Claims? {
        return try {
            Jwts.parser()
                .keyLocator { header ->
                    if (header !is JwsHeader || header.algorithm != "RS256") return@keyLocator null
                    val kid = header.keyId
                    if (kid != null) verificationKeys[kid] else rsaKey.toRSAPublicKey()
                }
                .requireIssuer(issuer)
                .requireAudience(audience)
                .build()
                .parseSignedClaims(token)
                .payload
        } catch (e: Exception) {
            null
        }
    }

    fun getUserIdFromToken(token: String): String? {
        return validateToken(token)?.subject
    }
}
