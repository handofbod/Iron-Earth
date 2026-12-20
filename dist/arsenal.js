export const sides=['Allies','Axis']
export const roles=['Rifleman','Assault','Support','Marksman','Engineer']
export const icons=['rifle','assault','support','scope','engineer']
function gun(name,mag,damage,delay,reload,kick,spread,auto=false) {
  return {name,mag,damage,delay,reload,kick,spread,auto}
}
export const weapons=[
  [gun('M1 Garand',8,90,.24,1.85,.029,.006),gun('M1A1 Thompson',30,36,.093,2.1,.015,.018,true),gun('M1918 BAR',20,53,.111,2.3,.022,.016,true),gun('M1903 Springfield',5,130,.92,2.45,.045,.009),gun('M1 Carbine',15,52,.17,1.75,.017,.009)],
  [gun('Kar98k',5,115,.64,2.12,.035,.005),gun('MP 40',32,40,.11,2.06,.015,.016,true),gun('MG 42',50,38,.071,3.45,.02,.022,true),gun('Scoped Kar98k',5,135,.9,2.45,.046,.009),gun('Gewehr 43',10,72,.26,1.96,.024,.007)]
]
export const pistols=[gun('M1911A1',7,46,.19,1.59,.027,.023),gun('Walther P38',8,41,.173,1.54,.023,.021)]
export const grenades=['Mk II','M24 stick grenade']
export function mechanism(side,role,pistol=false){
 if(pistol)return 'slide'
 if(role===3)return 'single'
 if(side===1&&role===0)return 'stripper'
 if(side===0&&role===0)return 'clip'
 if(side===1&&role===2)return 'belt'
 return 'mag'
}
export function shortName(side,role){
 return [['M1 Garand','Thompson','BAR','M1903','M1 Carbine','M1911A1','Mk II'],['Kar98k','MP 40','MG 42','Kar98k','G 43','P38','M24']][side][role]
}
// All profiles face the muzzle to the right. Internal cutouts use the even-odd rule.
const guard='<path fill="none" stroke="currentColor" stroke-width="1.7" d="M57 24 Q57 34 67 32 L73 32 L75 24 M66 24 Q63 28 68 29"/>'
const garand='M1 24L34 21L48 18H58V13H62L66 16H96L101 14H149V16H158V18H180V14H183V18H190V21H158V24H124L119 25H79L74 27H54Q49 23 43 26L37 29L3 38H1Z M75 18H92V19H75Z M126 17H145V18H126Z'
const mauser='M0 24L34 22L52 17H62L64 15H76V17H92V14H99L103 16L149 17V18H175V14H178V18H187V20H158V22H133L126 24H80L74 27H55Q50 23 42 26L35 29L1 37Z M74 20H92V21H74Z'
const scope='<path d="M47 7H58V8H90L97 5H109V13H97L90 11H81V17H77V11H65V17H61V11H58V12H47Z M70 6H75V9H70Z"/>'
const shapes=[
  [`<path d="${garand}"/>${guard}`,
   '<path d="M20 23L59 18L62 17V14H67V9H70V13H85L87 11H90V14H127V18H130V20H157V15H161V19H167V23H124L113 25H101L99 40H91L92 25H84L78 29L75 40H64L70 27L65 24L56 24L44 31L20 38Z M103 17H119V18H103Z M78 23L78 27L82 25V23Z"/><path d="M104 21H133L132 27H106Z"/>',
   '<path d="M4 24L40 21L51 17H58V14H64V9H68V14H113V17H124V19H163V16H166V18H177V15H180V18H190V22H145L143 26H112L103 25L101 40L87 39V25H77L71 29H59L49 25L44 29L5 38Z M66 17H93V19H66Z M102 18H112V20H102Z M62 25L64 28H71L74 25Z"/><path d="M156 21L134 30H124L154 20Z"/>',
   `<path d="${mauser}"/>${guard}${scope}`,
   '<path d="M12 23L49 21L58 16H63V12H68V15H88V13H130V17H157L162 15H168V18H176V21H138L132 24L96 25L94 35L83 34V25H74L72 27H57Q53 24 49 27L42 31L13 38Z M76 18H91V19H76Z M24 27L34 25V27L24 29Z"/>'+guard],
  [`<path d="${mauser}"/>${guard}`,
   '<path d="M23 24L43 22H59L65 17H70V12H74V16H105V13H109V17H114V19H149V15H153V19H163V22H141L126 24H109L107 41H98L99 25H85L82 29H74L71 39H62L67 26L61 25L54 26L26 37H22Z M27 26H50L27 34Z M74 24L75 27H81L83 24Z M80 18H92V20H80Z"/>',
   '<path d="M1 18L24 16L33 19H44V15H60V11H69V15H94V13H98V16H127V12H131V16H163V13H166V18H179L189 15V23L179 21H166V23H102L99 26H89L86 28H73L69 39H59L62 26H53L50 23H30L26 25L2 31Z M71 23V26H81L84 23Z M106 18H114V20H106ZM117 18H125V20H117ZM128 18H136V20H128ZM139 18H147V20H139ZM150 18H158V20H150Z"/><circle cx="91" cy="27" r="9"/><path d="M154 21L123 31H111L151 21Z"/>',
   `<path d="${mauser}"/>${guard}${scope}`,
   '<path d="M4 22L34 21L45 18H54V13H59V16H82V13H135L138 17H154V19H171V14H174V18H184V21H152V23H128L125 25H97L96 35L81 34V25L74 27H56Q49 23 43 26L35 30L5 37Z M63 18H78V19H63Z M97 17H115V19H97Z"/>'+guard]
]
export const profile=(side,role)=>`<svg class="gun" viewBox="-2 -1 194 46" aria-hidden="true" fill-rule="evenodd">${shapes[side][role]}</svg>`
