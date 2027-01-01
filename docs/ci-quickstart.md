# CI quickstart

For a third-party repository, copy `caseharbor.mjs` into `tools/`, then add a workflow such as `.github/workflows/caseharbor.yml`:

```yaml
name: CaseHarbor

on:
  push:
  pull_request:

permissions:
  contents: read

jobs:
  scan:
    runs-on: ubuntu-latest
    steps:
      - name: Check out the repository
        uses: actions/checkout@v4
        with:
          persist-credentials: false

      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 24

      - name: Check Git paths
        run: node tools/caseharbor.mjs
```

The scan checks the repository's indexed Git paths. A clean scan exits with code 0; findings exit with code 1 and fail the workflow so path conflicts can be fixed before release.
