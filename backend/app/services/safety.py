import re
from dataclasses import dataclass

from app.schemas.repair import RepairResult


@dataclass(frozen=True)
class SafetyRule:
    pattern: re.Pattern[str]
    warning: str
    seek_professional: bool


SAFETY_RULES: tuple[SafetyRule, ...] = (
    SafetyRule(
        pattern=re.compile(r"\b(gas\s*leak|smell(?:s|ing)?\s+(?:of\s+)?gas|natural\s+gas|propane|carbon\s+monoxide|co\s+alarm)\b", re.I),
        warning="Possible gas or carbon monoxide hazard: evacuate immediately, avoid switches or flames, and contact emergency services or your gas utility.",
        seek_professional=True,
    ),
    SafetyRule(
        pattern=re.compile(r"\b(spark(?:s|ing)?|arcing|burning\s+smell|smoke|fire|charred|melted\s+wire|breaker\s+panel|fuse\s+box|main\s+panel|exposed\s+wir(?:e|ing)|240\s*v|high\s+voltage)\b", re.I),
        warning="Electrical/fire hazard detected: turn off power at the breaker if safe to do so and hire a licensed electrician.",
        seek_professional=True,
    ),
    SafetyRule(
        pattern=re.compile(r"\b(asbestos|black\s+mold|toxic\s+mold|lead\s+paint|sewage|sewer\s+backup|refrigerant|freon)\b", re.I),
        warning="Hazardous material exposure risk: avoid disturbing the area and contact a certified remediation or HVAC specialist.",
        seek_professional=True,
    ),
    SafetyRule(
        pattern=re.compile(r"\b(load[- ]bearing|structural\s+crack|foundation\s+crack|sagging\s+ceiling|collaps(?:e|ing)|roof\s+truss)\b", re.I),
        warning="Possible structural hazard: do not alter load-bearing components and consult a structural engineer or licensed contractor.",
        seek_professional=True,
    ),
    SafetyRule(
        pattern=re.compile(r"\b(water\s+(?:near|in|touching)\s+(?:outlet|wire|panel|electric)|flood(?:ed|ing)|burst\s+pipe)\b", re.I),
        warning="Water and electricity or major leak risk: shut off the main water supply and avoid wet areas near electrical fixtures.",
        seek_professional=True,
    ),
    SafetyRule(
        pattern=re.compile(r"\b(roof|ladder|height|electrical|outlet|wiring|switch|circuit)\b", re.I),
        warning="Take basic precautions: turn off the relevant power or water supply before starting and use appropriate protective gear.",
        seek_professional=False,
    ),
)

DEFAULT_SAFETY_WARNING = "Stop and consult a qualified professional if the issue worsens or you are unsure about any step."


def evaluate_local_safety(text: str) -> tuple[list[str], bool]:
    """Return matched safety warnings and whether a professional is required."""
    warnings: list[str] = []
    seek_professional = False

    for rule in SAFETY_RULES:
        if rule.pattern.search(text):
            if rule.warning not in warnings:
                warnings.append(rule.warning)
            if rule.seek_professional:
                seek_professional = True

    return warnings, seek_professional


def apply_safety_rules(description: str, result: RepairResult) -> RepairResult:
    """Merge local safety checks into Gemma's assessment without dropping model warnings."""
    combined_text = f"{description}\n{result.likely_issue}\n" + "\n".join(result.steps)
    local_warnings, force_professional = evaluate_local_safety(combined_text)

    merged_warnings: list[str] = []
    for warning in [*local_warnings, *result.safety_warnings]:
        cleaned = warning.strip()
        if cleaned and cleaned not in merged_warnings:
            merged_warnings.append(cleaned)

    if not merged_warnings:
        merged_warnings.append(DEFAULT_SAFETY_WARNING)

    return result.model_copy(
        update={
            "safety_warnings": merged_warnings,
            "seek_professional": result.seek_professional or force_professional,
        }
    )
