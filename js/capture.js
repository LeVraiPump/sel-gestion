// Lecture d'une capture d'écran dans le navigateur, avec Tesseract. L'image n'est envoyée nulle part, et rien n'est téléchargé avant la première capture.
import {T} from './langue.js';
import {Refus} from './regles.js';
import {lireMots,reperer,zones,ligneY,LIGNES} from './regles-capture.js';
const ici=f=>new URL('../vendor/ocr/'+f,import.meta.url).href;
// La version d'essai, en un seul fichier, fournit un ouvrier qui contient déjà tout.
const FICHIERS=globalThis.OCR_FICHIERS||{ouvrier:ici('worker.min.js'),moteur:ici('core.wasm.js'),langue:ici('').slice(0,-1)};
let pret=null;
const moteur=()=>pret??=(async()=>{
 const {default:Tesseract}=await import('../vendor/ocr/tesseract.esm.min.js');
 // langue = dossier de fra.traineddata.gz.
 const w=await Tesseract.createWorker('fra',1,{workerPath:FICHIERS.ouvrier,corePath:FICHIERS.moteur,langPath:FICHIERS.langue,workerBlobURL:!globalThis.OCR_FICHIERS,cacheMethod:'none'});
 return w;
})().catch(e=>{pret=null;throw e});
// Écart avec la couleur du fond, la plus fréquente de chaque ligne : le texte ressort en noir sur blanc, qu'il soit rose, vert ou sur la ligne surlignée.
function preparer(ctx,W,H){
 const o=ctx.getImageData(0,0,W,H),d=o.data,B=Math.max(48,Math.round(W/10)),clair=p=>(d[p]*2+d[p+1]*5+d[p+2])>>6;
 for(let y=0;y<H;y++)for(let x=0;x<W;x+=B){
  const n=Math.min(B,W-x),p=(y*W+x)*4,h=new Uint16Array(34);let c=1,r=0,v=0,b=0,t=0;
  for(let k=0;k<n;k++)h[clair(p+k*4)+1]++;for(let k=1;k<33;k++)if(h[k-1]+h[k]+h[k+1]>h[c-1]+h[c]+h[c+1])c=k;
  for(let k=0;k<n;k++){const q=p+k*4;if(Math.abs(clair(q)+1-c)<2){r+=d[q];v+=d[q+1];b+=d[q+2];t++}}
  r/=t;v/=t;b/=t;
  for(let k=0;k<n;k++){const q=p+k*4,e=Math.max(Math.abs(d[q]-r),Math.abs(d[q+1]-v),Math.abs(d[q+2]-b));d[q]=d[q+1]=d[q+2]=255-Math.min(255,Math.max(0,e-30)*1.7);d[q+3]=255}
 }
 ctx.putImageData(o,0,0);
}
// Le tableau est relu à part, zone par zone, avec un seul fond par ligne : ni drapeau, ni trait, ni ligne surlignée ne gênent.
function tableau(brut,W,H,G){
 const o=new ImageData(W,H),d=o.data.fill(255),u=G.u;
 for(let k=0;k<LIGNES;k++){
  const y1=Math.max(0,Math.round(ligneY(G,k)-12.5*u)),y2=Math.min(H,Math.round(ligneY(G,k)+12.5*u));
  for(const [a,b] of zones(G)){
   const x1=Math.max(0,Math.round(a)),x2=Math.min(W,Math.round(b)),h=new Uint32Array(64),f=[0,0,0];let n=0,c=0,haut=0;
   const chaque=g=>{for(let y=y1;y<y2;y++)for(let x=x1;x<x2;x++)g((y*W+x)*4)},clair=p=>(brut[p]*2+brut[p+1]*5+brut[p+2])>>5;
   chaque(p=>{h[clair(p)]++});for(let i=1;i<64;i++)if(h[i]>h[c])c=i;
   chaque(p=>{if(Math.abs(clair(p)-c)<2){n++;for(let i=0;i<3;i++)f[i]+=brut[p+i]}});if(!n)continue;
   const e=p=>Math.max(Math.abs(brut[p]-f[0]/n),Math.abs(brut[p+1]-f[1]/n),Math.abs(brut[p+2]-f[2]/n));
   chaque(p=>{haut=Math.max(haut,e(p))});if(haut<50)continue;
   chaque(p=>{d[p]=d[p+1]=d[p+2]=255-255*Math.min(1,Math.max(0,e(p)/haut-.12)*1.3)});
  }
 }
 return o;
}
export async function lireCapture(f){
 let img;try{img=await createImageBitmap(f)}catch{throw new Refus(T`${f.name} n’est pas une image lisible.`)}
 const W=img.width,H=img.height,c=new OffscreenCanvas(W,H),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0);
 const brut=x.getImageData(0,0,W,H).data;
 // Toute l'image, ou une seule colonne : début, largeur, agrandissement.
 // 11 = mots épars, dans n'importe quel ordre : leur position suffit.
 const lire=async(d=0,L=W,z=Math.min(3,Math.max(1,3100/W)),mode='11',signes='')=>{
  const g=new OffscreenCanvas(Math.round(L*z),Math.round(H*z)),y=g.getContext('2d');y.imageSmoothingQuality='high';y.drawImage(c,d,0,L,H,0,0,g.width,g.height);
  let r;try{const w=await moteur();await w.setParameters({tessedit_pageseg_mode:mode,tessedit_char_whitelist:signes});r=await w.recognize(await g.convertToBlob(),{},{blocks:true,text:false})}catch(e){console.error(e);throw new Refus(T`La lecture des captures n’a pas démarré. Recharge la page, ou saisis le résultat à la main.`)}
  return(r.data.blocks||[]).flatMap(b=>b.paragraphs).flatMap(p=>p.lines).flatMap(l=>l.words).map(w=>({t:w.text,x0:d+w.bbox.x0/z,y0:w.bbox.y0/z,x1:d+w.bbox.x1/z,y1:w.bbox.y1/z}));
 };
 preparer(x,W,H);const haut=await lire(),G=reperer(haut,f.name);
 x.putImageData(tableau(brut,W,H,G),0,0);const table=await lire();
 // Les temps sont relus deux fois, seuls et agrandis : l'apostrophe des minutes se perd facilement.
 const d=Math.max(0,Math.round(G.bord-10*G.u)),L=Math.min(W-d,Math.round(G.droite-G.bord+20*G.u)),temps=[];for(const [z,mode] of[[4,'6'],[5,'11']])temps.push(await lire(d,L,Math.min(8,z/G.u),mode,'0123456789h\'"+.mst '));
 // Onglet actif : la plupart des points juste au-dessus et au-dessous du mot sont jaunes.
 const dore=m=>{let n=0,t=0;const h=m.y1-m.y0;for(const yy of[m.y0-h*.3,m.y1+h*.3])for(let k=0;k<=10;k++){const p=(Math.round(yy)*W+Math.round(m.x0+(m.x1-m.x0)*k/10))*4;t++;if(brut[p]>150&&brut[p+1]>100&&brut[p+1]<200&&brut[p+2]<90)n++}return n>t/2};
 return lireMots(haut,table,G,dore,f.name,temps);
}
