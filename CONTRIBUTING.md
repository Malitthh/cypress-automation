# Contributing

1. Fork this repository and clone your fork.
2. Follow the Quick start in the [README](README.md) and make sure `npm test` is green.
3. Create a branch: `git checkout -b test/what-you-add`
4. Add your test. The title of its `describe` starts with the risk it covers (see
   [docs/TEST-STRATEGY.md](docs/TEST-STRATEGY.md)). The rules are in [docs/CODE-GUIDE.md](docs/CODE-GUIDE.md).
5. Run `npm run format` and `npm run quality-gate`.
6. Commit, push to your fork and open a pull request to `main`.

## Commit messages

`type: what changed`, for example `test: check a pizza without ingredients`.
Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `revert`.

Questions? [Open an issue](https://github.com/Malitthh/cypress-automation/issues).
