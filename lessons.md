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
