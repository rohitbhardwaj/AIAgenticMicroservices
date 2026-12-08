# Contributing

Thanks for helping make agent-facing microservices easier to reason about.

Useful contributions include clearer explanations, additional failure experiments, corrected contracts, accessibility improvements, and small examples that expose a real architectural tradeoff.

## Before opening a pull request

1. Describe the concrete failure or learning gap and the behavior your change adds.
2. Keep examples runnable without credentials or paid services. Label any optional live integration and its setup requirements clearly.
3. Add a focused test when changing a correctness guarantee or failure-recovery behavior.
4. Run the checks below and update the relevant guide.
5. Use synthetic data. Do not include credentials, customer information, or private slides.

```bash
node examples/dreammart.mjs
node --test
node scripts/check-docs.mjs
```

The documentation check verifies local file links and selected contract structure. It is not a complete OpenAPI conformance validator or a live-link crawler.

## Reporting an issue

Include the affected file, reproduction command, observed result, expected result, and Node.js version when relevant. For a documentation question, link the section and describe what was unclear.

Keep discussions respectful and focused on the design. Label hypothetical examples and distinguish measured results from estimates.

Original contributions are made under this repository's [MIT License](LICENSE). Link to third-party resources and retain their attribution rather than copying their material without permission.
