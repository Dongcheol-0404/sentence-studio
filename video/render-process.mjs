import {bundle} from '@remotion/bundler';
import {selectComposition,renderMedia,renderStill} from '@remotion/renderer';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const serveUrl=await bundle({entryPoint:fileURLToPath(new URL('./src/process.tsx',import.meta.url))});
const composition=await selectComposition({serveUrl,id:'Process'});
if(process.argv.includes('--review')){
  await mkdir('review',{recursive:true});
  for(const frame of [200,900,1800,2700,3600,4250]){
    await renderStill({serveUrl,composition,frame,output:`review/process-${frame}.png`});
    console.log(`Review frame ${frame}`);
  }
}else{
  await mkdir('out',{recursive:true});
  let step=-1;
  await renderMedia({serveUrl,composition,codec:'h264',pixelFormat:'yuv420p',crf:19,concurrency:2,outputLocation:'out/sentence-studio-process.mp4',onProgress:({progress})=>{const s=Math.floor(progress*10);if(s!==step){step=s;console.log(`Render ${s*10}%`);}}});
  console.log('Complete: out/sentence-studio-process.mp4');
}
