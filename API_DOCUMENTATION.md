# API documentation

## `POST /api/assessments`
`Content-Type: application/json`, max body 8 KB. Responses are `Cache-Control: no-store`.

### Request
| Field | Type | Rules |
|---|---|---|
| `symptoms` | string | required, 5–1500 chars (trimmed) |
| `age` | integer | optional, 0–120 |
| `duration` | string | required, 1–100 chars (the UI offers "Not sure") |
| `severity` | `"mild" \| "moderate" \| "severe"` | required |
| `additionalInformation` | string | optional, ≤ 1000 chars |

Unknown fields are rejected (the API deliberately accepts no names, emails, phone numbers or locations).

```json
{ "symptoms": "Headache and fever", "age": 28, "duration": "2 days", "severity": "moderate", "additionalInformation": "" }
```

### Success: `200`
```json
{
  "success": true,
  "data": {
    "urgency": "medium",
    "summary": "…",
    "possibleConditions": [{ "name": "…", "explanation": "…" }],
    "recommendation": "…",
    "warningSigns": ["…"],
    "disclaimer": "…",
    "safety": {
      "emergencyDetected": false,
      "urgencyRaisedBySafetyRules": false,
      "guidance": null,
      "categories": [],
      "generatedBy": "ai"
    }
  }
}
```
`safety` is computed by server rules, not the model. `generatedBy: "safety-rules"` means an emergency pattern matched and the response was produced **without calling the AI**. `disclaimer` is always server-controlled text. The example above is illustrative, not clinically validated.

### Errors
```json
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Please review your submitted information.", "fieldErrors": { "symptoms": ["…"] } } }
```
| HTTP | `code` | When |
|---|---|---|
| 400 | `VALIDATION_ERROR`, `INVALID_JSON` | Bad input / unparsable body |
| 403 | `FORBIDDEN_ORIGIN` | Cross-origin browser request |
| 405 | n/a | Non-POST method |
| 413 | `PAYLOAD_TOO_LARGE` | Body over 8 KB |
| 429 | `RATE_LIMITED` | Over the limit (6 / 60 s / client). Includes `Retry-After` |
| 502 | `AI_PROVIDER_ERROR`, `AI_INVALID_RESPONSE` | Provider failure, timeout, malformed or schema-invalid output |
| 503 | `AI_UNAVAILABLE` | API key not configured (addition to the 502 case) |
| 500 | `INTERNAL_ERROR` | Anything unexpected; details are never exposed |

### Behavioural notes
- Order: origin → size/JSON → validation → **safety screen** → rate limit → AI → overrides. Emergency matches return before the rate limiter on purpose (a throttle must never withhold emergency guidance). This differs slightly from a "rate limit first" ordering.
- Urgency can be raised by the safety rules (`elevated` → at least `medium`, `emergency` → `high`) but never lowered.
