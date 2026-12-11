# GAMERON-V9 Lessons Ledger

## [PIXELART] Round 6 | candidate | verified
- **Rule ID**: PIXELART-001
- **Trigger**: Drawing a bridge deck or boardwalk whose walkable band is taller than ~16px
- **Observed Failure**: Suaka Gambut crossing drawn as full-height upright staves read as a fence standing in the water, and the owner had to report it after it was live
- **Root Cause**: Plank loops filled the whole walkable band (46px tall, 6px wide per board) instead of surfacing a deck, so board direction dominated and the surface never read as walkable
- **Changed Rule**: When drawing a deck -> keep boards shallow along the travel axis, add kerbs/bollards, a shadow on the water and piles -> verify with a 4-6x render crop that it reads as a surface, not a wall

## [PROPS] Round 6 | candidate | verified
- **Rule ID**: PROPS-001
- **Trigger**: Placing scattered props (ferns, leaf litter, ginger) after a new structure is drawn
- **Observed Failure**: Ferns and litter were painted straight over the stream bridge and the scooping deck
- **Root Cause**: The canal had an explicit scatter exclusion box but the stream crossing and dip pad were added without one; onTrail only sweeps the earth tracks
- **Changed Rule**: When adding a structure -> add its footprint to every scatter exclusion list -> verify by rendering the footprint and checking no prop pixels land on it

## [HARNESS] Round 6 | candidate | verified
- **Rule ID**: HARNESS-001
- **Trigger**: Sizing a render harness canvas for renderGameWorld
- **Observed Failure**: Canvases sized width*scale left most of the frame unpainted and looked like a huge black hole in the new sections
- **Root Cause**: Viewport.width/height are canvas pixels and scale is zoom; the blit half-extent is width/scale/2, so a width*scale canvas paints only the top-left fraction
- **Changed Rule**: When shooting a harness frame -> create the canvas at exactly width x height and pass scale as zoom -> verify a corner pixel is opaque

## [DEPLOY] Round 6 | candidate | verified
- **Rule ID**: DEPLOY-001
- **Trigger**: Reporting a deployment as done
- **Observed Failure**: Earlier rounds reported a branch updated without stating the deployed ref/sha
- **Root Cause**: Git-integration deployments are disabled on presiden-apa (createDeployments: disabled), so pushes never build and the served commit drifts silently
- **Changed Rule**: When reporting a deploy -> read ready_state, aliasAssigned and githubCommitSha from the API -> verify the served sha equals the pushed sha before saying done

## [PIXELART] Round 7 | candidate | verified
- **Rule ID**: ROADS-001
- **Trigger**: Marking a fork, glade or worn patch on a trail
- **Observed Failure**: Every junction carried a pale disc on the track and the worn centre repeated on a fixed beat, so the trails read as a dashed path with circles stuck to it
- **Root Cause**: Wear was stamped with concentric drawPixelBlob ellipses and a fixed i += 8 stride; neither shape follows the direction of travel
- **Changed Rule**: When marking trail wear -> fan flat shallow spans along the branches with stepped ends and vary the scuff stride -> verify at 2x that no circle or repeat pattern is visible

## [PIXELART] Round 7 | candidate | verified
- **Rule ID**: SIGN-001
- **Trigger**: Placing a wayfinding sign in a new area
- **Observed Failure**: The sanctuary direction signs were single-line boards with no readable arrow, too small next to the village signs and pointing nowhere useful
- **Root Cause**: New sign defs were added with board kind, no sub-label and a default arrow, while the anchors in engine.ts were left at the old spot
- **Changed Rule**: When adding a sign -> use a post with rooflet, emblem, two-line label and an arrow matching the track -> verify the sprite at 1.4x and keep engine.ts anchors in sync

## [SCENE] Round 8 | candidate | verified
- **Rule ID**: SCENE-001
- **Trigger**: Shipping a new playable area
- **Observed Failure**: Suaka Gambut went live as a flat green lawn with scattered trees and one thin trail - nothing that made it a place
- **Root Cause**: The pass drew terrain polys, a stream and a trail, then stopped: no floor light, no understory scatter, no inhabited prop cluster to anchor the space
- **Changed Rule**: When adding an area -> ship floor light, understory scatter and one inhabited prop cluster before calling it done -> verify a gameplay-scale render has depth and a focal point, not flat fill

## [ROADS] Round 9 | candidate | verified
- **Rule ID**: ROADS-002
- **Trigger**: South-east peat hollow trail curled back on itself and ended at 1712,648 in open peat with no destination
- **Observed Failure**: A dead-end rounded trail segment; player walks a long curve to nothing
- **Root Cause**: Branch was authored as scenery, never linked to the neighbouring dipterocarp trail, and no landmark sat at its terminus
- **Changed Rule**: ROADS-001
