import {test} from 'node:test'
import assert from 'node:assert/strict'
import {checkName,frontView,separateEyewear} from '../public/villagers.js'

test('names are trimmed and exact matches exclude the villager being edited',()=>{
  const people=[{id:'1',name:'Robin'},{id:'2',name:'  Sam '}]
  assert.ok(checkName('   ',people).error)
  assert.ok(checkName(' Robin ',people).error)
  assert.ok(checkName('Sam',people,'1').error)
  assert.equal(checkName(' Robin ',people,'1').name,'Robin')
  assert.equal(checkName(' robin ',people).name,'robin')
  assert.equal(checkName(' May Ann ',people).name,'May Ann')
})

test('portraits face forward without rotating the editor or saved state',()=>{
  for(const direction of [0,1,2,3]){
    const state={direction,hair:7}
    assert.deepEqual(frontView(state),{direction:0,hair:7})
    assert.equal(state.direction,direction)
  }
})

test('legacy eyewear retains its frame color and frees the hat slot',()=>{
  for(const [hats,eyewear] of [[95,1],[89,2],[90,3],[85,4]]){
    const saved={hats,colors:{hats:0x552277}}
    const state=separateEyewear(saved)
    assert.equal(state.hats,0)
    assert.equal(state.eyewear,eyewear)
    assert.equal(state.colors.eyewear,0x552277)
    assert.equal(saved.hats,hats)
    state.hats=6
    assert.deepEqual(separateEyewear(state),state)
  }
})

test('ordinary legacy hats stay selected with no eyewear and black default frames',()=>{
  const state=separateEyewear({hats:91,colors:{}})
  assert.equal(state.hats,91)
  assert.equal(state.eyewear,0)
  assert.equal(state.colors.eyewear,0)
})
