// A changed base level is distinct from enhancers and printed reward data.
export function monsterLevel(g,m){const effect=(g?.combatCards||[]).findLast(e=>e.basePowerOverride!==undefined&&e.targets?.includes(m.uid));return effect?.basePowerOverride??(m.bunnyBig?15:m.printedPower)??m.power}
