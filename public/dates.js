export function wallpaperAt(hour){
  if(hour<6)return 'midnight'
  if(hour<7)return 'dawn'
  if(hour<18)return 'day'
  if(hour<19)return 'sunset'
  return 'night'
}

export const months='January February March April May June July August September October November December'.split(' ')
export function monthGrid(year,month){
  const offset=(new Date(Date.UTC(year,month,1)).getUTCDay()+6)%7
  const days=new Date(Date.UTC(year,month+1,0)).getUTCDate()
  return Array.from({length:Math.ceil((offset+days)/7)*7},(_,i)=>{
    const day=i-offset+1
    return day<1||day>days?0:day
  })
}
export const dateKey=(y,m,d)=>[y,String(m+1).padStart(2,'0'),String(d).padStart(2,'0')].join('-')
export const occurs=(entry,date)=>entry.date===date||
  (entry.annual && entry.date.slice(-5)===date.slice(-5) && Number(entry.date.split('-')[0])<=Number(date.split('-')[0]))
