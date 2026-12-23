import {login,logout,session,watch,save,remove} from './cloud.js'
import {monthGrid,months,dateKey,occurs,wallpaperAt} from './dates.js?v=wallpaper2'
import {canvas,render,icon} from './avatar.js'
import {editAvatar,avatarState} from './app.js'
import {checkName,frontView} from './villagers.js'

const $=id=>document.getElementById(id)
const heading=(id,text)=>$(id).querySelector('h2').textContent=text
const alertBox=id=>$(id).querySelector('[role=alert]')
const action=(label,handler)=>{
  const button=document.createElement('button')
  button.textContent=label
  button.onclick=handler
  return button
}
let uid, subscriptions=[], people=[], events=[], month=0, year=2027, activeDate, editing
const errors={
  'auth/popup-blocked':'Allow pop-ups for this site, then try signing in again.',
  'auth/unauthorized-domain':'Add '+location.hostname+' to Authorized domains in Firebase Authentication settings.',
  'auth/web-storage-unsupported':'Allow browser storage for this site and try again.',
  'auth/operation-not-supported-in-this-environment':'Open the calendar in Chrome, Safari or another full browser.',
  'auth/network-request-failed':'Cannot reach Firebase. Check your connection.',
  'auth/too-many-requests':'Too many attempts. Try again later.',
  'auth/configuration-not-found':'Set up Authentication in Firebase Console first.',
  'auth/operation-not-allowed':'Enable Google in Firebase Authentication → Sign-in method.',
  'permission-denied':'Access denied. Check the Firestore rules for this project.'
}
function message(error){
  return errors[error.code]||'Firebase could not complete this request ('+(error.code||'connection error')+').'
}
function open(id){
  const alert=alertBox(id)
  if(alert)alert.textContent=''
  $(id).showModal()
  $(id).scrollTop=0
}
for(const button of document.querySelectorAll('.close'))button.onclick=()=>button.closest('dialog').close()

async function run(id,button,operation){
  const dialog=$(id), alert=alertBox(id)
  alert.textContent=''
  button.disabled=true
  const blocker=e=>e.preventDefault()
  dialog.addEventListener('cancel',blocker)
  dialog.querySelector('.close').disabled=true
  const timer=setTimeout(()=>{
    alert.textContent='Waiting for Firebase. Check your connection. Closing this window won’t cancel a pending save.'
    dialog.querySelector('.close').disabled=false
    dialog.removeEventListener('cancel',blocker)
  },7000)
  try{
    await operation()
    dialog.close()
  } catch(error){
    alert.textContent=message(error)
  }
  finally{
    clearTimeout(timer)
    button.disabled=false
    dialog.querySelector('.close').disabled=false
    dialog.removeEventListener('cancel',blocker)
  }
}

const signIn=$('google')
signIn.onclick=async()=>{
  $('signInError').textContent=''
  signIn.disabled=true
  signIn.setAttribute('aria-busy','true')
  try{
    await login()
  }catch(error){
    if(!['auth/popup-closed-by-user','auth/cancelled-popup-request'].includes(error.code)){
      $('signInError').textContent=message(error)
    }
  }finally{
    signIn.disabled=false
    signIn.removeAttribute('aria-busy')
  }
}
$('logout').onclick=()=>logout().catch(error=>$('sync').textContent=message(error))

function refresh(){
  drawMonth()
  if($('agenda').open)drawAgenda()
}
function portrait(person,waistUp=false){
  const c=canvas(20,waistUp?27:40)
  render(c,frontView(person.state))
  return c
}
function drawPeople(){
  $('people').replaceChildren()
  if(!people.length)$('people').textContent='Create your first villager.'
  for(const person of people){
    const b=action(person.name,()=>maker(person))
    b.prepend(portrait(person))
    $('people').append(b)
  }
}
$('library').onclick=()=>{drawPeople();open('avatars')}
$('create').onclick=()=>maker()
function maker(person){
  editing=person?.id
  $('person').value=person?.name??''
  $('erase').hidden=!person
  editAvatar(person?.state)
  open('maker')
}
$('store').onclick=()=>{
  const {name,error}=checkName($('person').value,people,editing)
  if(error){
    alertBox('maker').textContent=error
    $('person').focus()
    return
  }
  run('maker',$('store'),()=>save(uid,'avatars',editing,{name,state:avatarState()}))
}
function confirmDelete(type,id,name,dialog){
  $('confirm').querySelector('p').textContent='Delete “'+name+'”? '+(type==='avatars'?'Existing birthdays will keep their titles and show a star.':'This removes the event and all its repeats.')
  $('yes').onclick=()=>run('confirm',$('yes'),async()=>{
    await remove(uid,type,id)
    $(dialog).close()
  })
  open('confirm')
  $('no').focus()
}
$('no').onclick=()=>$('confirm').close()
$('erase').onclick=()=>confirmDelete('avatars',editing,$('person').value,'maker')

const sprites=new Image()
sprites.src='./assets/calendar.png'
await sprites.decode()
function extractSymbol(type){
  const [x,y,w,h]=type==='flag'?[355,159,32,26]:[22,220,20,21]
  const c=canvas(w,h)
  const ctx=c.getContext('2d')
  ctx.drawImage(sprites,x,y,w,h,0,0,w,h)
  // The source is a screenshot. Discard the pale parchment around each sprite.
  const pixels=ctx.getImageData(0,0,w,h)
  const p=pixels.data
  for(let i=0;i<p.length;i+=4){
    if(p[i]>215&&p[i+1]>200&&p[i+2]>160)p[i+3]=0
  }
  ctx.putImageData(pixels,0,0)
  return c
}
const symbols={flag:extractSymbol('flag'),star:extractSymbol('star')}
function symbol(type,placement=''){
  const source=symbols[type]??symbols.star
  const c=canvas(source.width,source.height)
  c.className='symbol '+type+' '+placement
  c.getContext('2d').drawImage(source,0,0)
  return c
}
function pairPortraits(first,second){
  const left=portrait(first,true),right=portrait(second,true)
  const {width:w,height:h}=left
  const pixels=c=>c.getContext('2d').getImageData(0,0,w,h).data
  const a=pixels(left),b=pixels(right)
  // Find the closest spacing where the two silhouettes touch without overlap.
  let offset=0
  for(let y=0;y<h;y++){
    let end=w-1,start=0
    while(end>=0&&!a[(y*w+end)*4+3])end--
    while(start<w&&!b[(y*w+start)*4+3])start++
    offset=Math.max(offset,end+1-start)
  }
  const pair=canvas(w+offset,h)
  const ctx=pair.getContext('2d')
  ctx.drawImage(left,0,0)
  ctx.drawImage(right,offset,0)
  pair.className='pair'
  return pair
}
function birthdayPerson(entry){
  return entry.marker==='birthday'&&people.find(p=>p.id===entry.avatar)
}
function drawMarkers(cell,entries){
  const birthdays=[]
  let flag=false,star=false
  for(const entry of entries){
    if(entry.marker==='flag')flag=true
    else {
      const birthday=birthdayPerson(entry)
      if(birthday)birthdays.push(birthday)
      else star=true
    }
  }
  if(birthdays.length>=2)cell.append(pairPortraits(birthdays[0],birthdays[1]))
  else if(birthdays.length)cell.append(portrait(birthdays[0],true))
  const corner=document.createElement('i')
  corner.className='corner'
  if(birthdays.length>2){
    const extra=document.createElement('img')
    extra.src='assets/body_icon.png'
    extra.alt='Additional birthdays'
    corner.append(extra)
  }
  if(flag){
    if(birthdays.length)corner.append(symbol('flag'))
    else cell.append(symbol('flag','center'))
  }
  if(star){
    if(birthdays.length||flag)corner.append(symbol('star'))
    else cell.append(symbol('star','under-date'))
  }
  if(corner.childElementCount)cell.append(corner)
}
$('earlier').append(icon(28,50,12,11))
$('later').append(icon(40,50,12,11))
function move(delta){
  const index=year*12+month+delta
  year=Math.floor(index/12)
  month=index%12
  drawMonth()
}
$('earlier').onclick=()=>move(-1)
$('later').onclick=()=>move(1)
const forDate=date=>events.filter(entry=>occurs(entry,date))
function highlightToday(now){
  const days=$('days')
  const key=dateKey(now.getFullYear(),now.getMonth(),now.getDate())
  const current=days.querySelector('[aria-current="date"]')
  if(current?.dataset.date===key)return
  current?.removeAttribute('aria-current')
  days.querySelector('[data-date="'+key+'"]')?.setAttribute('aria-current','date')
}
function drawMonth(){
  $('earlier').disabled=month===0&&year===2027
  $('later').disabled=month===11&&year===275759
  $('month').textContent=months[month]+' '+year
  const days=$('days')
  days.replaceChildren()
  for(const text of ['M','T','W','Th','F','Sa','Su']){
    const label=document.createElement('div')
    label.textContent=text
    days.append(label)
  }
  for(const day of monthGrid(year,month)){
    if(!day){days.append(document.createElement('span'));continue}
    const date=dateKey(year,month,day)
    const entries=forDate(date)
    const cell=action(day,()=>{
      activeDate=date
      drawAgenda()
      open('agenda')
    })
    cell.dataset.date=date
    cell.title=entries.map(e=>e.title).join(', ')
    cell.setAttribute('aria-label',months[month]+' '+day+', '+year+' '+cell.title)
    drawMarkers(cell,entries)
    days.append(cell)
  }
  highlightToday(new Date())
}
function drawAgenda(){
  heading('agenda',months[month]+' '+Number(activeDate.slice(-2))+', '+year)
  $('entries').replaceChildren()
  for(const entry of forDate(activeDate)){
    const b=action('',()=>editEvent(entry))
    const person=birthdayPerson(entry)
    const details=document.createElement('span')
    details.textContent=entry.title
    if(entry.notes){
      const note=document.createElement('small')
      note.textContent=entry.notes
      details.append(note)
    }
    b.append(person?portrait(person):symbol(entry.marker),details)
    $('entries').append(b)
  }
  if(!$('entries').children.length)$('entries').textContent='No events yet.'
}
$('add').onclick=()=>editEvent()
function editEvent(entry){
  const form=$('event').querySelector('form')
  const fields=form.elements
  const {marker,avatar,annual,date,title,notes}=fields
  heading('event',entry?'Edit event':'New event')
  title.value=entry?.title??''
  notes.value=entry?.notes??''
  date.value=entry?.date??activeDate
  const missing=entry?.marker==='birthday'&&!people.some(person=>person.id===entry.avatar)
  marker.value=missing?'star':entry?.marker??(people.length?'birthday':'flag')
  avatar.replaceChildren(new Option('Choose a villager',''))
  for(const person of people)avatar.add(new Option(person.name,person.id))
  avatar.value=entry?.avatar||''
  const updatePicker=()=>{
    $('pick').hidden=marker.value!=='birthday'
    avatar.required=!$('pick').hidden
    annual.checked=avatar.required
    if(avatar.required&&!people.length)alertBox('event').textContent='Create a villager in My villagers first.'
    else alertBox('event').textContent=''
  }
  marker.onchange=updatePicker
  avatar.onchange=()=>{
    if(avatar.value&&!title.value.trim())title.value=avatar.selectedOptions[0].textContent+"'s birthday"
  }
  $('deleteEvent').hidden=!entry
  $('deleteEvent').onclick=()=>confirmDelete('events',entry.id,entry.title,'event')
  form.onsubmit=e=>{
    e.preventDefault()
    if(!title.value.trim()){title.focus();return}
    const data={title:title.value.trim(),notes:notes.value.trim(),date:date.value,marker:marker.value,
      avatar:avatar.required?avatar.value:'',annual:annual.checked}
    run('event',e.submitter,async()=>{
      await save(uid,'events',entry?.id,data)
      $('agenda').close()
      const [y,m]=data.date.split('-').map(Number)
      year=y
      month=m-1
      drawMonth()
    })
  }
  open('event')
  updatePicker()
  if(entry)annual.checked=entry.annual
}

const scenery=$('scenery')
let pinned=false
try{pinned=localStorage.getItem('calendar.background')==='board'}catch{}
scenery.onclick=()=>{
  pinned=!pinned
  try{localStorage.setItem('calendar.background',pinned?'board':'chickens')}catch{}
  refreshWallpaper()
}
let wallpaperTimer
const wallpaper=$('wallpaper')
function refreshWallpaper(){
  clearTimeout(wallpaperTimer)
  $('home').classList.toggle('pinned',pinned)
  scenery.title=pinned?'Switch to chicken wallpapers':'Switch to wooden board'
  scenery.setAttribute('aria-label',scenery.title)
  wallpaper.hidden=!uid||pinned
  if(!uid)return
  const now=new Date()
  highlightToday(now)
  if(pinned){
    const midnight=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1)
    wallpaperTimer=setTimeout(refreshWallpaper,midnight-now)
    return
  }
  const period=wallpaperAt(now.getHours())
  const file=period+'.jpg'
  if(wallpaper.dataset.file!==file||wallpaper.complete&&!wallpaper.naturalWidth){
    wallpaper.dataset.file=file
    wallpaper.src='./wallpapers/'+file
  }
  wallpaperTimer=setTimeout(refreshWallpaper,60000-now.getSeconds()*1000-now.getMilliseconds())
}
window.addEventListener('online',refreshWallpaper)
document.addEventListener('visibilitychange',refreshWallpaper)
window.addEventListener('pageshow',refreshWallpaper)

session(user=>{
  subscriptions.forEach(stop=>stop())
  subscriptions=[]
  for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close()
  uid=user
  refreshWallpaper()
  people=[]
  events=[]
  month=0
  year=2027
  $('landing').hidden=!!uid
  $('home').hidden=!uid
  $('sync').textContent=''
  $('people').replaceChildren()
  $('entries').replaceChildren()
  $('days').replaceChildren()
  if(!uid)return
  drawMonth()
  const error=e=>$('sync').textContent=message(e)
  subscriptions=[
    watch(uid,'avatars',data=>{
      people=data.sort((a,b)=>a.name.localeCompare(b.name))
      drawPeople()
      refresh()
    },error),
    watch(uid,'events',data=>{events=data;refresh()},error)
  ]
})


