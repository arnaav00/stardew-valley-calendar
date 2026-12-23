export function checkName(input,people,editing){
  const name=input.trim()
  if(!name)return {error:'Give your villager a name.'}
  if(people.some(person=>person.id!==editing&&person.name.trim()===name)){
    return {error:'Another villager already has that name.'}
  }
  return {name}
}

export const frontView=state=>({...state,direction:0})
