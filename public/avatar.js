import {separateEyewear} from './villagers.js'
// Sprite coordinates, color mapping and layering adapted from lybell-art/stardew-dressup.
import {colorArrayToHex,hexToColorArray,changeBrightness,multiplyColor,getPrismaticColor} from './colors.js'

const [skin,hats,extras,shirts,pants,sleeves,labels]=await Promise.all(
  ['skinData','hatsData','hairstyleData','shirtData','pantsData','sleeveData','items']
  .map(key=>fetch('./data/'+key+'.json').then(res=>res.json())))
const sheets={}
await Promise.all(['farmer_base','farmer_base_bald','farmer_girl_base','farmer_girl_base_bald',
  'hairstyle','hairstyles2','hats','shirts','pants','ui'].map(async key=>{
  const image=new Image()
  image.src='./assets/'+key+'.png'
  await image.decode()
  sheets[key]=image
}))

const hairIds=[...Array(56).keys(),...Object.keys(extras).map(Number).filter(id=>id>0)]
const covered=[7,1,7,11,7,5,6,7,7,9,7,11,7,7,7,7,30,17,23,23,20,23,30,23,24,25,30,27,28,29,30,23,
  32,33,34,30,36,30,30,39,30,41,46,43,44,45,46,47,6,52,50,51,52,53,54,55]
const eyewear=[null,
  {kind:'glasses',name:'Glasses',dyeable:true},
  {kind:'sun',name:'Sunglasses'},
  {kind:'goggles',name:'Goggles'},
  {kind:'radioactive',name:'Radioactive Goggles'}
]
export const catalog={body:skin,hair:hairIds,hats:[null,...hats],eyewear,shirts,pants}
export function info(key,i) {
  const item=catalog[key][i]
  if(key==='eyewear')return item??{name:'No eyewear'}
  const id=key==='hats'?i-1:i
  const name=labels[item?.name??key+'.name.'+id] || ({body:'Skin tone',hair:'Hairstyle'}[key]+' '+(i+1))
  return {name:item?name:key==='hats'?'No hat':name,
    dyeable:item?.dyeable||key==='body'||key==='hair',prism:item?.prismatic}
}
export function canvas(w,h) {
  const c=document.createElement('canvas')
  c.width=w
  c.height=h
  return c
}
export function icon(x,y,w,h) {
  const c=canvas(w,h)
  c.getContext('2d').drawImage(sheets.ui,x,y,w,h,0,0,w,h)
  return c
}

const scratch=canvas(20,32).getContext('2d',{willReadFrequently:true})
function blit(ctx,sheet,sx,sy,w,h,x,y,tint=0xffffff,flip=false,map=null) {
  scratch.clearRect(0,0,w,h)
  scratch.drawImage(sheets[sheet],sx,sy,w,h,0,0,w,h)
  if(map || tint!==0xffffff){
    const pixels=scratch.getImageData(0,0,w,h)
    const p=pixels.data
    for(let j=0;j<p.length;j+=4){
      if(!p[j+3])continue
      const rgb=(p[j]<<16)+(p[j+1]<<8)+p[j+2]
      const color=map ? map.get(rgb)??rgb : multiplyColor(rgb,tint)
      p.set(hexToColorArray(color),j)
    }
    scratch.putImageData(pixels,0,0)
  }
  ctx.save()
  ctx.translate(x+(flip?w:0),y)
  if(flip)ctx.scale(-1,1)
  ctx.drawImage(scratch.canvas,0,0,w,h,0,0,w,h)
  ctx.restore()
}

function hair(ctx,id,d,x,y,tint) {
  const extra=extras[id]
  const row=d===3&&!extra?.useUniqueLeft?1:d
  blit(ctx,extra?.sheet??'hairstyle',(extra?.tileX??id%8)*16,
    (extra?.tileY??Math.floor(id/8)*6)*16+row*32,16,32,x,y,tint,row!==d)
}
function shirt(ctx,id,row,x,y,color){
  const sx=id%16*8,sy=Math.floor(id/16)*32+row*8
  blit(ctx,'shirts',sx,sy,8,8,x,y)
  blit(ctx,'shirts',sx+128,sy,8,8,x,y,color)
}
function dye(state,key){
  const item=catalog[key][state[key]]
  if(item?.prismatic)return getPrismaticColor((performance.now()%3000)/3000)
  return item?.dyeable?state.colors[key]:colorArrayToHex(item?.color??[255,255,255])
}

// Eye positions are fixed on the body sprite, independent of the hairstyle.
function drawEyewear(ctx,kind,d,female,frame=0){
  const clear=kind==='glasses',green=kind==='radioactive'
  const sun=kind==='sun'
  if((clear||sun)&&d===2)return
  const colors=clear?{f:'#'+frame.toString(16).padStart(6,'0')}:sun?{f:'#251921',l:'#493449',h:'#927c88'}:
    {f:green?'#381752':'#591f30',s:green?'#8646bd':'#ae4851',
     l:green?'#49eb82':'#4995f5',b:green?'#24896c':'#3053bc',h:'#defdff'}
  const front=clear?['..ff..ff..','.f..ff..f.','.f..ff..f.','..ff..ff..']:
    sun?['ffffffffff','fhlffffhlf','fllf..fllf','.ff....ff.']:
    ['.ff....ff.','fhlsffshlf','fbbf..fbbf','.ff....ff.']
  const side=clear?['.....ffff','ffffff..f','.....f..f','......ff.']:
    sun?['.....ffff','fffffhlff','.....fllf','......ff.']:
    ['.....fff.','sssssfhlf','ffffffbbf','.....fff.']
  const back=['.ssssssss.','.ffffffff.']
  const rows=d===0?front:d===2?back:side
  const y=(d===0?14:d===2?14:13)+female
  ctx.save()
  if(d===3){ctx.translate(20,0);ctx.scale(-1,1)}
  rows.forEach((line,row)=>{
    for(let x=0;x<line.length;x++){
      if(line[x]==='.')continue
      ctx.fillStyle=colors[line[x]]
      ctx.fillRect(5+x,y+row,1,1)
    }
  })
  ctx.restore()
}

export function thumbnail(key,i,state){
  const c=canvas(20,20),ctx=c.getContext('2d')
  const color=dye({...state,[key]:i},key)
  if(key==='hair')hair(ctx,hairIds[i],0,2,1,state.colors.hair)
  if(key==='eyewear'&&i){
    // Center all four rows and leave room on each side of the widest pair.
    c.width=c.height=24
    ctx.translate(-8,-20)
    ctx.scale(2,2)
    drawEyewear(ctx,eyewear[i].kind,0,0,state.colors.eyewear)
  }else if(key==='hats'&&i)blit(ctx,'hats',(i-1)%12*20,Math.floor((i-1)/12)*80,20,20,0,1,color)
  if(key==='shirts'){
    ctx.imageSmoothingEnabled=false
    ctx.scale(2,2)
    shirt(ctx,shirts[i][state.gender],0,1,1,color)
  }
  if(key==='pants'){
    const id=pants[i].sheetIndex
    blit(ctx,'pants',id%10*192,Math.floor(id/10)*688+672,16,16,2,2,color)
  }
  if(key==='body'){
    ctx.fillStyle='#'+skin[i].mid.toString(16).padStart(6,'0')
    ctx.fillRect(3,3,14,15)
    ctx.fillStyle='#'+skin[i].light.toString(16).padStart(6,'0')
    ctx.fillRect(3,2,14,13)
  }
  return c
}

// Direction order is front, right, back, left. Hats and tops store left before back.
export function render(c,saved){
  const s=separateEyewear(saved)
  const ctx=c.getContext('2d')
  ctx.clearRect(0,0,c.width,c.height)
  const d=s.direction,back=d===2,flip=d===3,row=flip?1:d,fullRow=[0,1,3,2][d]
  const female=Number(s.gender==='female')
  const hat=hats[s.hats-1],top=shirts[s.shirts],sid=top[s.gender],pid=pants[s.pants].sheetIndex
  let id=hairIds[s.hair]
  if(hat?.hairDrawType===2)id=52
  if(hat?.hairDrawType===1)id=extras[id]?.coveredHair??covered[id]
  const bald=hat?.hairDrawType!==2 && (extras[id]?.isBald??(id>48&&id<56))
  const base=(female?'farmer_girl_base':'farmer_base')+(bald?'_bald':'')
  const tone=skin[s.body],eye=s.colors.body,sleeve=sleeves[sid],tint=dye(s,'shirts')
  const colors=['light','mid','dark'].map((k,n)=>top.sleeveless?tone[k]:
    sleeve.dyeable&(4>>n)?multiplyColor(sleeve[k],tint):sleeve[k])
  const replacement=[tone.light,tone.mid,tone.dark,eye||10,changeBrightness(eye,-75),...colors]
  const map=new Map([0xf9ae89,0xe06b65,0x6b003a,0x682b0f,0x2d1206,0x8e1f0c,0x701718,0x4a0c06]
    .map((key,i)=>[key,replacement[i]]))
  const body=x=>blit(ctx,base,x,row*32,16,32,2,4,undefined,flip,map)
  if(back)body(96)
  body(0)
  blit(ctx,'pants',pid%10*192+96*female,Math.floor(pid/10)*688+32*row,16,32,2,4,dye(s,'pants'),flip)
  shirt(ctx,sid,fullRow,6,19-back+female,tint)
  const hy=2-back+female+Number(!hat?.ignoreHairstyleOffset&&[3,6,8].includes(id%16))
  const drawHat=(offset,height)=>blit(ctx,'hats',(s.hats-1)%12*20,Math.floor((s.hats-1)/12)*80+
    fullRow*20+offset,20,height,0,hy+offset,dye(s,'hats'))
  const mask=back&&hat?.isMask
  if(mask)drawHat(0,11)
  hair(ctx,id,d,2,4+Number(id<16)+female,s.colors.hair)
  if(s.eyewear)drawEyewear(ctx,eyewear[s.eyewear].kind,d,female,s.colors.eyewear)
  if(hat)drawHat(mask?11:0,mask?9:20)
  if(!back)body(96)
}
