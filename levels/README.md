# Official levels

The official levels of the level-based games, one JSON file per level, copied unchanged from the game
client repository `UCAB-hexablock-game`, folder `assets/levels/`, branch `develop` at commit `2c8822b`.

- `hexa-fit/01.json` … `15.json`: Hexa Fit (at least 15 levels, SPEC §2).
- `hexa-sort/01.json` … `10.json`: Hexa Sort (at least 10 levels, SPEC §2).

Each file has `id`, `number` and `difficulty`, plus the fields of its game. When the API loads a file,
`number` and `difficulty` become the common part of the level, every other field except `id` becomes
its `data`, and the id is derived again as `${gameId}-${number}` (the file's `id` is ignored).

To refresh them after the levels change in the game repository, from this repository's root:

```sh
git -C ../UCAB-hexablock-game fetch origin
for g in hexa-fit hexa-sort; do
  for f in $(git -C ../UCAB-hexablock-game ls-tree --name-only origin/develop assets/levels/$g/); do
    git -C ../UCAB-hexablock-game show origin/develop:$f > levels/$g/$(basename $f)
  done
done
```

Then update the commit above and load them with `npm run db:levels -- --overwrite` (see the README).
