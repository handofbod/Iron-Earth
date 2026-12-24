import assert from 'node:assert/strict'
import {Thumbstick} from '../dist/thumbstick.js'

function pad(left){
  const element={
    left,firstElementChild:{style:{}},classList:{add(){},remove(){}},
    setPointerCapture(id){this.captured=id},
    getBoundingClientRect(){return {left:this.left,top:100,width:120,height:120}}
  }
  const stick=new Thumbstick(element)
  function send(event,pointerId,x=0,y=0){
    element['on'+event]({pointerId,clientX:element.left+60+x,clientY:160+y,preventDefault(){}})
  }
  return {element,stick,send}
}

const move=pad(20),look=pad(640)
move.send('pointerdown',1,2,2)
look.send('pointerdown',2,16,-16)
assert.equal(move.element.captured,1)
assert.equal(look.element.captured,2)
assert.equal(Math.hypot(move.stick.x,move.stick.y),0)
assert.ok(look.stick.x>0&&look.stick.x<.7&&look.stick.y===-look.stick.x)
move.send('pointermove',1,-80,-80)
assert.ok(move.stick.x<0&&move.stick.y<0)
assert.ok(Math.abs(Math.hypot(move.stick.x,move.stick.y)-1)<1e-8)

// A second finger cannot steal an occupied stick or release its owner.
move.send('pointerdown',3,50,0)
move.send('pointerup',3)
assert.equal(move.element.captured,1)
assert.ok(move.stick.x<0)
look.send('pointercancel',2)
assert.equal(look.stick.x,0)
assert.equal(look.element.firstElementChild.style.transform,'')
move.send('pointermove',1,0,-100)
assert.equal(move.stick.y,-1)
move.send('lostpointercapture',1)
assert.equal(move.stick.y,0)

// The same controls read their new positions after a layout switch.
move.element.left=640
look.element.left=20
move.send('pointerdown',5,0,45)
look.send('pointerdown',6,-45,0)
assert.equal(move.stick.y,1)
assert.equal(look.stick.x,-1)
move.send('pointerup',5)
assert.equal(move.stick.y,0)
assert.equal(look.stick.x,-1)
look.stick.reset()
look.send('pointermove',6,45,0)
assert.equal(look.stick.x,0)
console.log('Independent thumbsticks, dead zone, swapping sides and pointer cancellation passed')
