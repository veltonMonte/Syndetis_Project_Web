package com.syndetis.core.service

import com.syndetis.core.exception.BusinessRuleException
import org.springframework.stereotype.Component
import tools.jackson.databind.JsonNode
import tools.jackson.databind.ObjectMapper
import java.net.URI
import java.time.Instant

@Component
class LayoutValidator(private val mapper: ObjectMapper) {
    fun validateAndSerialize(layout: JsonNode): String {
        val serialized = mapper.writeValueAsString(layout)
        if (serialized.toByteArray(Charsets.UTF_8).size > MAX_BYTES) {
            throw BusinessRuleException("Layout excede 256 KB")
        }
        if (!layout.isObject || layout.path("schemaVersion").asInt(-1) != 1) {
            throw BusinessRuleException("schemaVersion deve ser 1")
        }
        val theme = layout.path("theme")
        val sections = layout.path("sections")
        if (!theme.isObject || !sections.isArray || sections.isEmpty) {
            throw BusinessRuleException("theme e sections[] são obrigatórios")
        }
        var footerCount = 0
        sections.forEachIndexed { index, section ->
            if (!section.isObject || section.path("type").asText() !in SECTION_TYPES) {
                throw BusinessRuleException("Tipo de seção não permitido")
            }
            if (section.path("type").asText() == "footer") {
                footerCount++
                if (footerCount > 1 || index != sections.size() - 1) {
                    throw BusinessRuleException("O rodapé de sistema deve ser único e permanecer no fim da página")
                }
            }
            validateFreeFields(section)
        }
        val themeBounds = mapOf("typeScale" to 0.8..1.4, "radius" to 0.0..1.0, "spacing" to 0.0..64.0)
        themeBounds.forEach { (key, bounds) ->
            if (theme.has(key)) {
                val value = theme.path(key).asText().toDoubleOrNull()
                if (value == null || !value.isFinite() || value !in bounds || (key == "spacing" && value % 1.0 != 0.0))
                    throw BusinessRuleException("Token de tema fora do limite permitido")
            }
        }
        checkFields(layout)
        return serialized
    }

    fun requireSystemSectionsPreserved(previous: JsonNode, next: JsonNode) {
        if (previous.path("sections").any { it.path("type").asText() == "footer" } &&
            next.path("sections").none { it.path("type").asText() == "footer" }) {
            throw BusinessRuleException("O rodapé de sistema não pode ser removido")
        }
    }

    private fun validateFreeFields(section: JsonNode) {
        if (section.has("position")) {
            val pos = section.path("position")
            if (!pos.isObject || pos.properties().any { it.key !in setOf("desktop", "mobile") }) {
                throw BusinessRuleException("Posição de elemento inválida")
            }
            pos.properties().forEach { (_, point) ->
                val x = point.path("x").takeIf { it.isNumber }?.asDouble()
                val y = point.path("y").takeIf { it.isNumber }?.asDouble()
                if (!point.isObject || point.properties().any { it.key !in setOf("x", "y") } ||
                    x == null || !x.isFinite() || x !in -100.0..100.0 ||
                    y == null || !y.isFinite() || y !in -3000.0..6000.0
                ) {
                    throw BusinessRuleException("Coordenadas de posição fora do limite permitido")
                }
            }
        }
        if (section.has("style")) {
            val style = section.path("style")
            if (!style.isObject || style.properties().any { it.key !in STYLE_KEYS }) {
                throw BusinessRuleException("Propriedade de estilo não permitida")
            }
            STYLE_BOUNDS.forEach { (key, bounds) ->
                if (style.has(key)) {
                    val number = style.path(key).takeIf { it.isNumber }?.asDouble()
                    if (number == null || !number.isFinite() || number !in bounds) {
                        throw BusinessRuleException("Valor de estilo fora do limite permitido")
                    }
                }
            }
            if (style.has("shadow") && style.path("shadow").asText("") !in setOf("none", "soft", "strong")) {
                throw BusinessRuleException("Sombra inválida")
            }
            if (style.has("align") && style.path("align").asText("") !in setOf("start", "center", "end")) {
                throw BusinessRuleException("Alinhamento inválido")
            }
        }
        if (section.has("items")) {
            val items = section.path("items")
            if (!items.isArray || items.size() > 6) {
                throw BusinessRuleException("Lista de depoimentos inválida")
            }
            items.forEach { item ->
                val quote = item.path("quote")
                val author = item.path("author")
                if (!item.isObject || item.properties().any { it.key !in setOf("quote", "author") } ||
                    !quote.isTextual || quote.asText().length > 600 ||
                    (item.has("author") && (!author.isTextual || author.asText().length > 80))
                ) {
                    throw BusinessRuleException("Item de depoimento inválido")
                }
            }
        }
        if (section.has("targetDate")) {
            val raw = section.path("targetDate")
            if (!raw.isTextual || raw.asText().length > 40 || runCatching { Instant.parse(raw.asText()) }.isFailure) {
                throw BusinessRuleException("Data de contagem regressiva inválida")
            }
        }
    }

    private fun checkFields(root: JsonNode) {
        val pending = ArrayDeque<Pair<JsonNode, Int>>()
        pending.add(root to 0)
        while (pending.isNotEmpty()) {
            val (node, depth) = pending.removeFirst()
            if (depth > MAX_DEPTH) throw BusinessRuleException("Layout excede a profundidade permitida")
            if (node.isArray) node.forEach { pending.add(it to depth + 1) }
            if (node.isObject) node.properties().forEach { (name, value) ->
                if (name.endsWith("url", ignoreCase = true)) validateUrl(value)
                if (name.endsWith("color", ignoreCase = true)) validateColor(value)
                pending.add(value to depth + 1)
            }
        }
    }

    private fun validateUrl(node: JsonNode) {
        val uri = runCatching { URI(node.asText()) }.getOrNull()
        if (!node.isTextual || uri?.scheme?.lowercase() !in setOf("http", "https") || uri?.host.isNullOrBlank()) {
            throw BusinessRuleException("URL deve usar http ou https")
        }
    }

    private fun validateColor(node: JsonNode) {
        if (!node.isTextual || !COLOR.matches(node.asText())) {
            throw BusinessRuleException("Cor deve usar formato hexadecimal ou hsl()")
        }
    }

    private companion object {
        const val MAX_BYTES = 256 * 1024
        const val MAX_DEPTH = 32
        val SECTION_TYPES = setOf("hero", "product-grid", "product-detail", "category-list", "banner", "text", "footer")
        val STYLE_KEYS = setOf("width", "minHeight", "backgroundColor", "textColor", "borderWidth", "borderColor", "borderRadius", "shadow", "zIndex", "align")
        val STYLE_BOUNDS = mapOf(
            "width" to 10.0..100.0,
            "minHeight" to 0.0..1200.0,
            "borderWidth" to 0.0..12.0,
            "borderRadius" to 0.0..64.0,
            "zIndex" to 0.0..50.0,
        )
        val COLOR = Regex("^(#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?|hsl\\([0-9]{1,3},\\s*[0-9]{1,3}%,\\s*[0-9]{1,3}%\\))$")
    }
}
