export function checkName(input,people,editing){
  const name=input.trim()
  if(!name)return {error:'Give your villager a name.'}
  if(people.some(person=>person.id!==editing&&person.name.trim()===name)){
    return {error:'Another villager already has that name.'}
  }
  return {name}
}

export const frontView=state=>({...state,direction:0})

// Older saves put eyewear in the hat slot. Leave every other hat ID intact.
export const oldEyewear=new Map([[95,1],[89,2],[90,3],[85,4]])
export function separateEyewear(state){
  const old=oldEyewear.get(state.hats)
  if(!old&&state.eyewear!=null)return state
  return {...state,hats:old?0:state.hats,eyewear:old??0,
    colors:{...state.colors,eyewear:state.colors.eyewear??state.colors.hats??0}}
}
