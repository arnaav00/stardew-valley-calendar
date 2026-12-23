import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises'
import sharp from 'sharp'

await mkdir('public/wallpapers',{recursive:true})
for(const period of ['midnight','dawn','day','sunset','night']){
  await copyFile('wallpapers/'+period+'.jpg','public/wallpapers/'+period+'.jpg')
}

// Accept the web SDK snippet copied from Firebase Console without executing it.
const snippet=await readFile('.env','utf8')
const config={}
for(const key of ['apiKey','authDomain','projectId','storageBucket','messagingSenderId','appId']){
  const match=snippet.match(new RegExp('["\']?\\b'+key+'["\']?\\s*[:=]\\s*["\']?([\\w.:-]+)'))
  if(!match)throw new Error('Missing Firebase '+key+' in .env')
  config[key]=match[1]
}
await mkdir('public/generated',{recursive:true})
const book=sharp('public/assets/stardew-book.png')
const background='#87CEEB'
for(const size of [180,192,512]){
  await book.clone().resize(size,size).flatten({background})
    .png().toFile('public/generated/book-'+size+'.png')
}
// Keep the book inside Android's circular safe area on shaped icons.
await book.clone().resize(400,400).extend({top:56,bottom:56,left:56,right:56,background})
  .flatten({background}).png().toFile('public/generated/book-maskable.png')
await writeFile('public/generated/config.js','export default '+JSON.stringify(config))
for(const name of ['app','auth','firestore']){
  const sdk=await readFile('node_modules/firebase/firebase-'+name+'.js','utf8')
  await writeFile('public/generated/'+name+'.js',sdk.replaceAll(/https:\/\/www\.gstatic\.com\/firebasejs\/[^/]+\/firebase-app\.js/g,'./app.js'))
}
