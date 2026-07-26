"use strict";
function redact(value) {
  let text = String(value ?? "");
  const patterns = [
    [/\bgh[pousr]_[A-Za-z0-9_]{20,}\b/g, "[GITHUB_TOKEN_REDACTED]"],
    [/\bgithub_pat_[A-Za-z0-9_]{20,}\b/g, "[GITHUB_TOKEN_REDACTED]"],
    [/\bsk-[A-Za-z0-9_-]{12,}\b/g, "[OPENAI_KEY_REDACTED]"],
    [/(authorization\s*:\s*bearer\s+)[A-Za-z0-9._~+/=-]+/gi, "$1[TOKEN_REDACTED]"]
  ];
  for (const [pattern, replacement] of patterns) text = text.replace(pattern, replacement);
  return text;
}
module.exports = { redact };
