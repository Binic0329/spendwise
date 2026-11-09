# Agent workflow

- Work on one explicitly approved Story at a time. Never start the next Story without explicit user approval.
- Keep changes small and reviewable; use [the roadmap](docs/roadmap.md) for scope and acceptance criteria.
- Run relevant tests. Document failures, limitations, and unrun checks.
- Never commit secrets. Never deploy or change external resources without approval.
- Complete every Story with two Korean reports: `docs/stories/<story-id>/code-review.md` and `docs/stories/<story-id>/learning-report.md` (e.g. `1.1`). Follow the respective [templates](docs/templates/).
- Ensure reports match actual code and verified results, cite implementation files and relevant code, and distinguish verification from assumptions or untested behavior.
