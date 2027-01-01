# 4. Put fusing first, and let affinity and drones grow from it

- Status: accepted
- Date: 2027-01-01
- Decided by: Dave chose the direction and approved the proposal. Claude wrote the proposal and chose the numbers.

## Context

Playtesting and the simulator agreed that each turn had an obvious best move. Dave wanted to use the mechanics there already were, with
fusing first, and to move affinity and new drones into the background.

Moving fusing to round 1 wasn't enough. It played two cards for one action, so a careful simulated player fused on 91% of the turns
where it could.

## Decision

- Fusing is open from round 1, and a fusion waits in the hand until it is played. Building it early costs an action now for a stronger
  one later.
- Affinity comes from the elements of the cards a drone fuses, and new drones from Spare Parts that weren't used to reinforce. Neither
  costs packs, so packs are only loaded or burned on each other.
- The first round has fusing alone. Everything else is explained when it first comes up.
- On screen, packs are drives, cards are runes and fusions are bindrunes. The code keeps its older names.

## Consequences

- A careful simulated player beat enemies 9% stronger than a simple one could in round 1, up from 3% when fusions played at once. That
  gap is how much good play counts.
- Whether to fuse is still rarely a hard choice. Which pair, and when to use it, are.
- Spare Parts have two uses, keeping a fusion or building a drone, and the two come out close in the simulator.
- Runs go further than before for a player who uses every pack. Enemy strength is still to be settled.
