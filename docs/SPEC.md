# Rules and formats of 2048

What the web app and the iPad app have in common.

The board has 3, 4 or 5 cells a side; the goal is the tile 256, 2048 or 2048. A move slides all tiles as far as they go; two equal ones that meet become one, each tile at most once per move, beginning at the side moved to. The points of a move are the sum of the new tiles. After reaching the goal the game goes on as long as the player likes.

New tiles come from the seed of the game: tile number *n* (0 and 1 at the start, then one after each move) uses `SeededRandom(mixed(seed, n))`; first `below(number of empty cells)`, counted by rows, then `below(10)`, where 0 means a 4 and all else a 2. So undoing a move and repeating it gives the same tile.

## Game

`{ id, size, seed, moves, undos, seconds, celebrated, updatedAt }`. `moves` is a text of the letters L, R, U and D. A game whose moves cannot be played is refused. One game is kept per size.

## Result

`{ id, slot, won, score, best, moves, undos, seconds, finishedAt }`. `slot` is the size as text. A result is recorded when the goal is reached, when nothing can move any more, and when a new game replaces one with moves; always under the id of the game, so a game has one result. Taking back the last move removes it.

## Random numbers

`SeededRandom` is sfc32, as in `site/js/random.js`: started with (seed, 0x9E3779B9, 0x243F6A88, 1) and 12 numbers thrown away. `below(n)` is the next number modulo n; `shuffled` goes from the end (Fisher-Yates). `mixed(seed, n)` is `seed xor (n * 0x9E3779B9)` in 32 bits.

## Backup

JSON: `{ "format": "2048-backup", "version": 1, "settings": {…}, "games": […], "results": […] }`. Times are milliseconds since 1970, `seconds` the time played. What is unknown or damaged is left out when reading. Restoring adds to what is there: of two games in the same place the later one stays, results are joined by their id.
