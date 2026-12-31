import {readFileSync as read, writeFileSync} from "node:fs"
const get=f=>read(f,'utf8')
writeFileSync('dist/server/index.js','const cards='+get('cards.json')+', html='+JSON.stringify(get('index.html').replace('/*STYLE*/',()=>get('style.css')).replace('/*APP*/',()=>get('app.js')))+';\n'+get('worker/index.js'))
