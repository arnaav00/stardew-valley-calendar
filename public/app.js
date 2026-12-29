import {separateEyewear,oldEyewear} from './villagers.js'
import {catalog, info, icon, thumbnail, render, canvas} from './avatar.js'
import {RGBtoHSB,HSBtoRGB,hexToColorArray,colorArrayToHex,getRandomClothesColor} from './colors.js'

const $=id=>document.getElementById(id)
const defaults={gender:'female',direction:0,body:0,hair:16,hats:0,eyewear:0,shirts:0,pants:0,
  colors:{eyewear:0,hair:0xd76536,body:0x682b0f,shirts:0xffffff,pants:0x4255ac}}
let state=structuredClone(defaults),key='body',page=0
export function editAvatar(saved=defaults){
  state=structuredClone(separateEyewear(saved))
  key=saved===defaults?'body':'hair'
  showSelection()
}
export const avatarState=()=>structuredClone(state)
const tabs={body:'Body',hair:'Hair',hats:'Hats',eyewear:'Eyewear',shirts:'Shirts',pants:'Pants'}
const palette=[0x383041,0x75402e,0xab592e,0xd76536,0xf4ae56,0xffdf96,0xe9e7df,0xea728e,0x9b6bd5,0x448ad1,0x45aa80]
const hatOrder=catalog.hats.map((_,i)=>i).filter(i=>!oldEyewear.has(i))
const length=()=>key==='hats'?hatOrder.length:catalog[key].length
const size=18
const count=()=>Math.ceil(length()/size)
const chosen=()=>info(key,state[key])
const preview=()=>render($('avatar'),state)
function button(parent,label,action,selected,content){
  const b=document.createElement('button')
  b.title=label
  b.setAttribute('aria-label',label)
  b.setAttribute('aria-pressed',selected)
  b.onclick=action
  if(content)b.append(content)
  parent.append(b)
  return b
}
for(const [i,k] of Object.keys(tabs).entries()){
  const b=button(document.querySelector('nav'),tabs[k],()=>{key=k;showSelection()},k===key,k==='eyewear'?thumbnail(k,1,defaults):icon([80,20,0,null,40,60][i],30,20,20))
  b.id='tab-'+k
  b.append(tabs[k])
}
for(const [id,x,y,w,h] of [['left',52,50,20,12],['right',72,50,20,12],['prev',28,50,12,11],
  ['next',40,50,12,11],['random',90,0,10,10],['male',0,50,14,16],['female',14,50,14,16]]){
  $(id).prepend(icon(x,y,w,h))
}

function showSelection(){
  page=Math.floor((key==='hats'?hatOrder.indexOf(state.hats):state[key])/size)
  $('custom').hidden=true
  update()
}
function drawGrid(){
  $('grid').replaceChildren()
  const start=page*size
  for(let pos=start;pos<Math.min(start+size,length());pos++){
    const i=key==='hats'?hatOrder[pos]:pos
    const empty=(key==='hats'||key==='eyewear')&&i===0
    const b=button($('grid'),info(key,i).name,()=>{
      state[key]=i
      if(['shirts','pants'].includes(key))state.colors[key]=colorArrayToHex(catalog[key][i].color)
      $('custom').hidden=true
      update()
    },i===state[key],empty?'None':thumbnail(key,i,state))
    if(empty)b.className='none'
  }
}

function update(){
  preview()
  for(const k in tabs)$('tab-'+k).setAttribute('aria-pressed',key===k)
  $('section').textContent=({body:'Skin tone',hair:'Hairstyle'})[key]||tabs[key]
  $('page').textContent=(page+1)+' / '+count()
  $('page').parentElement.hidden=count()===1
  drawGrid()
  $('gender').hidden=key!=='body'
  for(const id of ['male','female'])$(id).setAttribute('aria-pressed',state.gender===id)
  const item=chosen()
  $('dyes').hidden=!item.dyeable
  if(item.dyeable){
    $('colorTitle').textContent=({body:'Eye',eyewear:'Frame',hair:'Hair',shirts:'Shirt',pants:'Pants'})[key]+' color'
    drawPalette()
  }
}
const hex=c=>'#'+c.toString(16).padStart(6,'0')
function drawPalette(){
  $('palette').replaceChildren()
  const swatches=key==='eyewear'?[0,...palette.slice(1)]:palette
  for(const color of swatches){
    const b=button($('palette'),hex(color),()=>{
      state.colors[key]=color
      $('custom').hidden=true
      update()
    },$('custom').hidden&&color===state.colors[key])
    b.style.backgroundColor=hex(color)
  }
  const custom=button($('palette'),'Custom color',()=>{
    $('custom').hidden=!$('custom').hidden
    drawPalette()
    const values=RGBtoHSB(...hexToColorArray(state.colors[key]))
    $('custom').replaceChildren()
    for(const [i,name] of ['Hue','Saturation','Brightness'].entries()){
      const label=document.createElement('label'),slider=document.createElement('input')
      slider.type='range'
      slider.max=i?100:360
      slider.value=values[i]
      slider.oninput=()=>{
        values[i]=+slider.value
        state.colors[key]=colorArrayToHex(HSBtoRGB(...values))
        preview()
        drawGrid()
        drawPalette()
      }
      label.append(name,slider)
      $('custom').append(label)
    }
  },!$('custom').hidden||!swatches.includes(state.colors[key]),'+')
  custom.className='rainbow'
  $('colorTitle').style.setProperty('--color',hex(state.colors[key]))
}
function cycle(delta){
  page=(page+delta+count())%count()
  update()
}
$('next').onclick=()=>cycle(1)
$('prev').onclick=()=>cycle(-1)
function rotate(step){
  state.direction=(state.direction+step+4)%4
  preview()
}
$('left').onclick=()=>rotate(-1)
$('right').onclick=()=>rotate(1)
for(const [el,fn] of [[$('grid'),cycle],[$('avatar'),rotate]]){
  let start
  el.ontouchstart=e=>start=e.touches[0].clientX
  el.ontouchend=e=>{
    const dx=start-e.changedTouches[0].clientX
    if(Math.abs(dx)>40)fn(Math.sign(dx))
  }
}
for(const gender of ['male','female'])$(gender).onclick=()=>{state.gender=gender;update()}
$('reset').onclick=()=>editAvatar()
$('random').onclick=()=>{
  for(const k in catalog){
    if(k==='hats'||k==='eyewear'){
      const options=k==='hats'?hatOrder:catalog.eyewear
      const i=Math.random()<.5?0:Math.floor(Math.random()*options.length)
      state[k]=k==='hats'?hatOrder[i]:i
      continue
    }
    const limit=k==='body'&&Math.random()<.75?6:catalog[k].length
    state[k]=Math.floor(Math.random()*limit)
    state.colors[k]=colorArrayToHex(HSBtoRGB(...getRandomClothesColor(k==='body')))
  }
  showSelection()
}
$('save').onclick=()=>{
  const out=canvas(200,400),ctx=out.getContext('2d')
  ctx.imageSmoothingEnabled=false
  ctx.drawImage($('avatar'),0,0,200,400)
  const a=document.createElement('a')
  a.href=out.toDataURL('image/png')
  a.download='farmer.png'
  a.click()
}
showSelection()
setInterval(()=>{
  if(['shirts','pants','hats'].some(k=>info(k,state[k]).prism))preview()
},60)
