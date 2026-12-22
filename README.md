[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/duborui117-jpg/turning-room-escape/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/duborui117-jpg/turning-room-escape/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

# The Turning Room — 2,592 Escapes

An original Canvas 2D escape room built inside a great brass gimbal observatory-library. Rotate the entire room in 90° steps (`0°`, `90°`, `180°`, `270°`) so gravity reshapes every loose object, reveals hidden clues, and aligns three foreground vault-door locks.

## Core Mechanic
- **Rotate the Whole Room**: Drag the bottom-left Great Brass Turning Wheel (or press `Q` / `E` / `←` / `→`) to rotate the observatory interior inside its degree-marked brass gimbal ring.
- **Gravity-Driven Physics**:
  - Loose books slide along the shelves and tip open a hollow volume hiding a key or marble.
  - The bolted glass aquarium keeps its water surface strictly level with the outside world, floating or sinking its brass key into the reachable corner.
  - The brass chandelier swings toward world-down; fireplace flames bend upward; dust motes drift sideways; the woven Persian rug flops open to expose an engraved brass floor plate; the rolling library ladder becomes a horizontal bridge; the grandfather clock pendulum swings true; the cobalt marble rolls along the brass wall labyrinth onto a pressure plate; the ceiling gold-leaf inscription becomes right-side-up and legible at `180°`; and the observatory cat relocates annoyed after each turn.
- **Three Orientation-Gated Vault Locks**: On the foreground oak door at the right edge — (I) Brass Vault Key Lock, (II) 4-Digit Mechanical Keypad, and (III) Rotating Celestial Symbol Dial Ring. Each lock's brass gear coupling only engages when the room is rotated to its required degree marking.
- **Mid-Game Decision Card**: Choose between **Turn Past Vertical Fast** (`1`, shake loose the vault key immediately at the cost of spilled banker's lamp oil) or **Creep One Notch** (`2`, read the ceiling clue clearly while the annoyed cat blocks the ladder until fed a Sardine Treat).
- **2,592 Deterministic Escapes**: `36` named observatory-libraries × `8` Gimbal Houses (varying brass patina, window weather, and cat coat) × `9` Clue Sets = `2,592` seeded rooms browsable in the illustrated **Atlas**, plus campaign progression, `60` Feats, `48` collectible Keepsakes, `3` contextual hints, pause/restart, and soft procedural WebAudio foley (`M` to mute).

## Run Locally
```bash
node serve.ts
# Open http://localhost:8080
```

## Build Dossier Locally
```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Screenshot Harness (`shots.json`)
- `?shot=play&seed=1` — Room rotated to `90°` mid-turn physics, compact Decision Card, Lock I open (`1/3`), inventory & gauges.
- `?shot=dial&seed=1` — Room inverted to `180°` (ceiling inscription upright), Keypad + Celestial Dial close-up panel & Clue Folio.
- `?shot=atlas&seed=1` — 2,592-Room Atlas with illustrated brass header, House filters, and escape seals.
- `?shot=escape&seed=1` — Dawn-lit escaped room with open oak door, score ledger, Feats, and Keepsake medallion.
