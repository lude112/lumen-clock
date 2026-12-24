import { withChrome } from './shots.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.dirname(fileURLToPath(import.meta.url));
await withChrome(async api => {
  await api.open('scene=flight&t=1&freeze');
  const r = await api.evalJS(`(()=>{
    const c=document.createElement('canvas');const g=c.getContext('2d');
    const out={};
    for(const [name,f] of [['B500','500 200px B'],['B400','400 200px B'],['M400','400 200px M']]){
      g.font=f;g.letterSpacing='0px';
      const m0=g.measureText('0');
      out[name]={adv:m0.width,l:m0.actualBoundingBoxLeft,r:m0.actualBoundingBoxRight,asc:m0.actualBoundingBoxAscent,
                 mw:g.measureText('m').width,mh:g.measureText('m').actualBoundingBoxAscent,
                 mslash:g.measureText('m/s').width};
    }
    return JSON.stringify(out);
  })()`);
  console.log(r);
});
