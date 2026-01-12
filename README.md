# AI Docker Builder (Hybrid & Security-First)

A high-assurance configuration generator that combines a deterministic template engine with AI-powered intent extraction. Designed for production-oriented environments where security is the primary constraint.

> [!IMPORTANT]
> This tool generates **configuration files only**. It does **NOT** execute Docker commands, run containers, or require access to a Docker daemon.

## Security-First Principles
- **Secure by Default**: Automatically applies internal networking for databases, non-root users, and minimal base images (Alpine/Slim).
- **Hardened Validation**: Every generated intent is scanned for public DB exposure, missing volumes, and resource limits.
- **Blocked Intent Tracking**: Explicitly records and warns about insecure user requests (e.g., exposing DB ports) instead of silently overriding them.
- **Posture Awareness**: Provides a real-time security posture score (heuristic) and advisory summary for every configuration.

## Hybrid Architecture
1. **Deterministic Logic (Primary)**: Simple, unambiguous intents are parsed via rule-based patterns, bypassing AI entirely for speed and consistency.
2. **AI Intent Extraction (Secondary)**: For natural language or complex requests, GPT-4 is used as a strict JSON intent extractor with an explicit failure mode for unresolvable input.
3. **Template Engine (Deterministic)**: All file content generation is handled by verified TypeScript code.
