import {test} from 'node:test'
import assert from 'node:assert/strict'
import {checkName,frontView} from '../public/villagers.js'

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
