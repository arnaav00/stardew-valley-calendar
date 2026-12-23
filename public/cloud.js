import config from './generated/config.js'
import {initializeApp} from './generated/app.js'
import {
  initializeAuth,indexedDBLocalPersistence,browserLocalPersistence,
  browserPopupRedirectResolver,GoogleAuthProvider,signInWithPopup,
  onAuthStateChanged,signOut
} from './generated/auth.js'
import {getFirestore,collection,doc,onSnapshot,setDoc,deleteDoc} from './generated/firestore.js'

const app=initializeApp(config)
const auth=initializeAuth(app,{
  persistence:[indexedDBLocalPersistence,browserLocalPersistence],
  popupRedirectResolver:browserPopupRedirectResolver
})
const db=getFirestore(app)
const google=new GoogleAuthProvider()
google.setCustomParameters({prompt:'select_account'})

// Remove the previous login shortcut from browsers that ran an earlier version.
try{localStorage.removeItem('calendar.lastAccount')}catch{/* Storage is unavailable. */}

export const login=()=>signInWithPopup(auth,google)
export const logout=()=>signOut(auth)
export const session=callback=>onAuthStateChanged(auth,user=>{
  if(user&&!user.providerData.some(provider=>provider.providerId==='google.com')){
    callback(null)
    return logout()
  }
  callback(user?.uid)
})
const path=(uid,type)=>collection(db,'users',uid,type)
export function watch(uid,type,receive,error){
  return onSnapshot(path(uid,type),snap=>receive(snap.docs.map(d=>({...d.data(),id:d.id}))),error)
}
export function save(uid,type,id,data){
  const list=path(uid,type)
  return setDoc(id?doc(list,id):doc(list),data)
}
export const remove=(uid,type,id)=>deleteDoc(doc(path(uid,type),id))
