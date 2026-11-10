# Agent workflow

- Work on one explicitly approved Story at a time. Never start the next Story without explicit user approval.
- Keep changes small and reviewable; use [the roadmap](docs/roadmap.md) for scope and acceptance criteria.
- Run relevant tests. Document failures, limitations, and unrun checks.
- Never commit secrets. Never deploy or change external resources without approval.
- Complete every Story with two Korean reports: `docs/stories/<story-id>/code-review.md` and `docs/stories/<story-id>/learning-report.md` (e.g. `1.1`). Follow the respective [templates](docs/templates/).
- Ensure reports match actual code and verified results, cite implementation files and relevant code, and distinguish verification from assumptions or untested behavior.

## Documentation style

- Write Korean reports and documentation in polite formal language (존댓말, 합니다체). Apply this style to explanations, instructions, and review questions while preserving code examples and technical facts.
- Provide one readable PDF combining code review and learning reports at Story completion; retain both Markdown source reports. Use main explanation, plain-language commentary, and project-specific examples. Keep PDF summaries concise and omit commit/PR identifiers and internal machine paths.
- Never include secret values, connection strings, or user home paths in reports; redact sensitive log excerpts. Separate current verified results from historical or user-reported results.
