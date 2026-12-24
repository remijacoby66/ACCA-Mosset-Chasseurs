import {createRequire} from 'module';import fs from 'fs';const {chromium}=createRequire('/opt/node-tools/')('playwright');
const b=await chromium.launch();const p=await b.newPage();await p.goto('http://localhost:8123/vide.html');p.on('pageerror',e=>console.log(e.message));
const u=await p.evaluate(async()=>{const m=await import('/neuf/matiere.js');const t=m.texMotifs(),{data,width:w,height:h,depth:d}=t.image;const c=document.createElement('canvas');c.width=w;c.height=h*d;c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data),w,h*d),0,0);return c.toDataURL('image/webp',.80)});
fs.writeFileSync('/tmp/w/app/neuf/decor/tissus.webp',Buffer.from(u.split(',')[1],'base64'));await b.close();
