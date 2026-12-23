import {test} from 'node:test'
import assert from 'node:assert/strict'
import {monthGrid,dateKey,occurs,wallpaperAt} from '../public/dates.js'

test('calendar wallpaper follows every local hour',()=>{
  assert.deepEqual(Array.from({length:24},(_,hour)=>wallpaperAt(hour)),[
    ...Array(6).fill('midnight'),'dawn',...Array(11).fill('day'),'sunset',...Array(5).fill('night')
  ])
})

test('January 2027 starts on Friday and ends on Sunday',()=>{
  const jan=monthGrid(2027,0)
  assert.deepEqual(jan.slice(0,7),[0,0,0,0,1,2,3])
  assert.equal(jan.at(-1),31)
  assert.equal(monthGrid(2027,1).length,28)
  assert.equal(monthGrid(2027,4).length,42)
})

test('day positions stay continuous across a full 400-year Gregorian cycle',()=>{
  let weekday=4
  for(let year=2027;year<2427;year++){
    const leap=year%4===0&&(year%100!==0||year%400===0)
    const lengths=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31]
    for(let m=0;m<12;m++){
      const grid=monthGrid(year,m)
      assert.equal(grid.length%7,0)
      assert.equal(grid.indexOf(1),weekday)
      assert.deepEqual(grid.filter(Boolean),Array.from({length:lengths[m]},(_,i)=>i+1))
      weekday=(weekday+lengths[m])%7
    }
  }
  assert.equal(weekday,4)
})

test('recurring dates start in the chosen year and keep their month and day',()=>{
  const event={date:dateKey(2028,1,29),annual:true}
  assert.equal(event.date,'2028-02-29')
  assert.equal(occurs(event,'2024-02-29'),false)
  assert.equal(occurs(event,'2029-02-28'),false)
  assert.equal(occurs(event,'2032-02-29'),true)
  event.annual=false
  assert.equal(occurs(event,'2032-02-29'),false)
  assert.equal(occurs(event,event.date),true)
})
