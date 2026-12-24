// Each stick owns one pointer until it lifts, even outside the ring.
export class Thumbstick{
 constructor(element){
   this.element=element
   this.reset()
   element.onpointerdown=e=>{
     if(this.id!==null)return
     e.preventDefault()
     element.setPointerCapture(e.pointerId)
     this.id=e.pointerId
     this.bounds=element.getBoundingClientRect()
     element.classList.add('active')
     this.drag(e)
   }
   element.onpointermove=e=>{if(e.pointerId===this.id)this.drag(e)}
   element.onpointerup=element.onpointercancel=element.onlostpointercapture=e=>{
     if(e.pointerId===this.id)this.reset()
   }
 }
 reset(){
   this.id=null;this.x=this.y=0
   this.element.classList.remove('active')
   this.element.firstElementChild.style.transform=''
 }
 drag(e){
   const {left,top,width,height}=this.bounds
   const dx=e.clientX-left-width/2,dy=e.clientY-top-height/2
   const radius=width*.31,distance=Math.hypot(dx,dy)
   // Ignore small offsets at rest and preserve a circular range on diagonals.
   const length=Math.min(1,distance/radius)
   const scale=Math.max(0,(length-.12)/.88)/(distance||1)
   this.x=dx*scale;this.y=dy*scale
   this.element.firstElementChild.style.transform='translate('+this.x*radius+'px,'+this.y*radius+'px)'
 }
}
