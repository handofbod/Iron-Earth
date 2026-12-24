export const sides=['Allies','Axis']
export const roles=['Rifleman','Assault','Support','Marksman','Engineer','Machine Gunner']
export const icons=['rifle','assault','support','scope','engineer','gunner']
export const GUNNER=5,PISTOL=roles.length,FRAG=PISTOL+1
function gun(name,mag,damage,delay,reload,kick,spread,auto=false) {
  return {name,mag,damage,delay,reload,kick,spread,auto}
}
export const weapons=[
  [
    gun('M1 Garand',8,90,.24,2.1,.029,.006),
    gun('M1A1 Thompson',30,36,.093,2.1,.015,.018,true),
    {...gun('M1918 BAR',20,53,.111,2.8,.022,.016,true),bipod:true},
    gun('M1903 Springfield',5,130,.92,3.6,.045,.009),
    gun('M1 Carbine',15,52,.17,1.8,.017,.009),
    {...gun('Browning M1919',100,47,.124,6.5,.031,.029,true),bipod:true}
  ],
  [
    {...gun('Kar98k',5,115,.64,2.9,.035,.005),roundDelay:.6},
    gun('MP 40',32,40,.11,2.25,.015,.016,true),
    gun('StG 44',30,43,.103,2.6,.018,.014,true),
    gun('Scoped Kar98k',5,135,.9,3.7,.046,.009),
    gun('Gewehr 43',10,72,.26,2.25,.024,.007),
    {...gun('MG 42',50,38,.071,5.5,.02,.022,true),bipod:true}
  ]
]
export const pistols=[gun('M1911A1',7,46,.19,1.6,.027,.023),gun('Walther P38',8,41,.173,1.5,.023,.021)]
export const grenades=['Mk II','M24 stick grenade']
export function mechanism(side,role,pistol=false){
 if(pistol)return 'slide'
 if(role===3)return 'single'
 if(side===1&&role===0)return 'stripper'
 if(side===0&&role===0)return 'clip'
 if(role===GUNNER)return 'belt'
 return 'mag'
}
export function shortName(side,role){
 return [['M1 Garand','Thompson','BAR','M1903','M1 Carbine','M1919','M1911A1','Mk II'],['Kar98k','MP 40','StG 44','Kar98k','G 43','MG 42','P38','M24']][side][role]
}
// The two views use the same overall lengths, in metres. The Browning
// carries the shoulder stock and bipod of the M1919A6.
export const lengths=[
  [1.105,.813,1.219,1.098,.904,1.346],
  [1.11,.833,.94,1.11,1.115,1.22]
]
