// Both endpoints import this schema. Bump the version when changing field order.
export const PROTOCOL=3
export const TICK_RATE=60
export const SNAPSHOT_RATE=20
export const CODE_LENGTH=6
export const pawnFields=[
  'team','role','human','name','x','y','z','yaw','pitch','crouch','moving','step',
  'pistol','flash','cool','hp','guard','dead','spawnIn','kills','deaths','captures','returns','bipod'
]
export const personalFields=[
  'soil','mined','placed','grenades','throwTime','priming','cycle','cycleTime','reloadTime',
  'reload','loading','loaded','empty','tool','swing','aim','kick','bob','eye','hurt','hit',
  'frag','swap','warning','running','source','killer','lethal','lastKill','headshot','reason'
]
