# Contributing

Taking over the project? Start with [docs/HANDOVER.md](docs/HANDOVER.md).

The best contribution is a label the checker got wrong.

1. Add it to `evals/tricky_labels.json`, or to `evals/allergy_phrases.json` if it misunderstood how an allergy was described. Run the tests and see it fail.
2. Fix the cause. A rule that covers a whole family of mistakes beats one more word in a list.
3. If you changed the rules in `scripts/shopper.py`, make the same change in `web/gate.js`. A test compares them. Then run `python3 tools/build_web.py`.
4. Run `python3 -m unittest discover -s tests` and `python3 evals/fuzz.py`.

Rules for changes:

- When in doubt, hold the product. A wrong "ask first" is a nuisance. A wrong "OK" can hurt someone.
- Every food-safety rule needs a public health source.
- Words that mark something harmless ("safe" lists) get extra care, because each one is a way for a real allergen to hide.
- No real household files, names or health details in issues, tests or commits.
- No new packages, hooks, servers or network access. The security tests will fail.
