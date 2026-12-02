package com.syndetis.core.service

import com.syndetis.core.exception.BusinessRuleException
import org.junit.jupiter.api.Test
import tools.jackson.databind.ObjectMapper
import kotlin.test.assertFailsWith
import kotlin.test.assertTrue

class LayoutValidatorTest {
    private val mapper = ObjectMapper()
    private val validator = LayoutValidator(mapper)

    @Test
    fun `accepts a supported e-commerce layout`() {
        val layout = mapper.readTree("""{"schemaVersion":1,"theme":{"primaryColor":"#123456"},"sections":[{"type":"product-grid"}]}""")
        assertTrue(validator.validateAndSerialize(layout).contains("product-grid"))
    }

    @Test
    fun `rejects unsupported sections and executable URLs`() {
        val unknown = mapper.readTree("""{"schemaVersion":1,"theme":{},"sections":[{"type":"script"}]}""")
        val executable = mapper.readTree("""{"schemaVersion":1,"theme":{},"sections":[{"type":"hero","imageUrl":"javascript:alert(1)"}]}""")
        assertFailsWith<BusinessRuleException> { validator.validateAndSerialize(unknown) }
        assertFailsWith<BusinessRuleException> { validator.validateAndSerialize(executable) }
    }

    @Test
    fun `rejects oversized layouts`() {
        val large = mapper.readTree("""{"schemaVersion":1,"theme":{},"sections":[{"type":"text","content":"${"x".repeat(270_000)}"}]}""")
        assertFailsWith<BusinessRuleException> { validator.validateAndSerialize(large) }
    }

    @Test
    fun preservesSystemFooter() {
        val previous = mapper.readTree("""{"sections":[{"type":"hero"},{"type":"footer"}]}""")
        val missing = mapper.readTree("""{"sections":[{"type":"hero"}]}""")
        assertFailsWith<BusinessRuleException> { validator.requireSystemSectionsPreserved(previous, missing) }
        validator.requireSystemSectionsPreserved(previous, previous)
    }

    @Test
    fun rejectsOutOfRangeThemeTokens() {
        listOf("NaN", "Infinity", "99", "-1").forEach { value ->
            val layout = mapper.readTree("""{"schemaVersion":1,"theme":{"typeScale":"$value"},"sections":[{"type":"hero"}]}""")
            assertFailsWith<BusinessRuleException> { validator.validateAndSerialize(layout) }
        }
        val valid = mapper.readTree("""{"schemaVersion":1,"theme":{"typeScale":"1.15","radius":"0.4","spacing":"16"},"sections":[{"type":"hero"}]}""")
        validator.validateAndSerialize(valid)
    }

    @Test
    fun `validates Maker free position, style, testimonials, countdown and footer order`() {
        val valid = mapper.readTree(
            """{"schemaVersion":1,"theme":{"primaryColor":"#0e3b43"},"sections":[
                {"type":"banner","editorType":"countdown","title":"Semana","targetDate":"2026-12-20T12:00:00Z","position":{"desktop":{"x":18,"y":-24},"mobile":{"x":0,"y":12}},"style":{"width":64,"borderRadius":24,"shadow":"strong","zIndex":3,"backgroundColor":"#ffffff","align":"center"}},
                {"type":"text","editorType":"testimonials","title":"Clientes","items":[{"quote":"Excelente acabamento.","author":"Marina"}]},
                {"type":"footer","text":"Casa Brisa"}
            ]}"""
        )
        assertTrue(validator.validateAndSerialize(valid).contains("Casa Brisa"))

        val invalidCases = listOf(
            """{"schemaVersion":1,"theme":{},"sections":[{"type":"footer"},{"type":"hero"}]}""",
            """{"schemaVersion":1,"theme":{},"sections":[{"type":"hero"},{"type":"footer"},{"type":"footer"}]}""",
            """{"schemaVersion":1,"theme":{},"sections":[{"type":"hero","position":{"desktop":{"x":250,"y":0}}}]}""",
            """{"schemaVersion":1,"theme":{},"sections":[{"type":"hero","style":{"width":5}}]}""",
            """{"schemaVersion":1,"theme":{},"sections":[{"type":"hero","style":{"css":"position:fixed"}}]}""",
            """{"schemaVersion":1,"theme":{},"sections":[{"type":"text","items":[{"quote":"a","extra":"x"}]}]}""",
            """{"schemaVersion":1,"theme":{},"sections":[{"type":"banner","targetDate":"amanha"}]}""",
        )
        invalidCases.forEach { raw ->
            assertFailsWith<BusinessRuleException> { validator.validateAndSerialize(mapper.readTree(raw)) }
        }
    }
}
