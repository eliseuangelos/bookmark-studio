import {S,art,toast} from '../engine/editor';
import {FL} from '../lib/fonts';
import {ttf} from '../lib/ttf';
import {toPng} from '../lib/image';
import type {ImposeOptions, Plan} from '../lib/impose';
import {plan} from '../lib/impose';
let LB=0;
async function libs(){if(LB)return;const[{jsPDF}]=await Promise.all([import('jspdf'),import('svg2pdf.js')]);window.jspdf={jsPDF};LB=1}


declare global { interface Window { jspdf: { jsPDF: any } } }
async function pdfFonts(doc:any){const u=new Map();S.els.forEach(e=>{const f=e.t=='text'&&!e.hide&&FL.find(x=>x[1]==e.ff);if(f){const d=e.fw>=600&&f[3].includes('7')?'7':f[3][0];u.set(f[0]+d,[f,d])}});
for(const[,[f,d]]of u){try{const fn=`${f[0]}-${d}.ttf`;doc.addFileToVFS(fn,await ttf(f[0],d));doc.addFont(fn,f[1],d=='7'?'bold':'normal');if(f[3].length==1)doc.addFont(fn,f[1],'bold')}catch(e){console.warn('fonte não embutida',f[1],e)}}}
const cellSvg=(p:Plan)=>{const b=p.b;return`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${p.iw}" height="${p.ih}" viewBox="0 0 ${p.iw} ${p.ih}"><defs><clipPath id="cc"><rect x="${-b}" y="${-b}" width="${S.w+2*b}" height="${S.h+2*b}"/></clipPath></defs><g transform="${p.rot?`translate(${p.ch} 0) rotate(90) `:''}translate(${b} ${b})"><g clip-path="url(#cc)">${art(b,0,1)}</g></g></svg>`};
function pmarks(d:any,X:number,Y:number,p:Plan){const x0=X+p.b,y0=Y+p.b,tw=p.rot?S.h:S.w,th=p.rot?S.w:S.h,o=p.b+1,L=3;d.setDrawColor(0);d.setLineWidth(.15);
for(const x of[x0,x0+tw])for(const y of[y0,y0+th]){const sx=x==x0?-1:1,sy=y==y0?-1:1;d.line(x+sx*o,y,x+sx*(o+L),y);d.line(x,y+sy*o,x,y+sy*(o+L))}}
function pcut(d:any,X:number,Y:number,p:Plan){d.setDrawColor(255,0,255);d.setLineWidth(.1);d.rect(X+p.b,Y+p.b,p.rot?S.h:S.w,p.rot?S.w:S.h)}
export async function mkpdf(a4:boolean,opts?:ImposeOptions):Promise<void>{const orig=S.els,bi0=S.bi,host=document.createElement('div');try{toast('Gerando PDF…');await libs();const{jsPDF}=window.jspdf;let pl:Plan,tot=1;
if(a4){if(!opts)return;pl=plan(opts,S);if(!pl.n)return toast('O marca-páginas não cabe na A4');tot=opts.q||pl.n}else pl={n:1,c:1,r:1,W:S.w,H:S.h,m:0,g:0,b:0,rot:0,cw:S.w,ch:S.h,iw:S.w,ih:S.h};
S.els=await Promise.all(orig.map(async e=>e.t=='image'&&!/^data:image\/(png|jpeg)/.test(e.href)?{...e,href:await toPng(e.href)}:e));
if(S.bi&&!/^data:image\/(png|jpeg)/.test(S.bi.href))S.bi={...S.bi,href:await toPng(S.bi.href)};const o=pl.W>pl.H?'l':'p',doc=new jsPDF({orientation:o,unit:'mm',format:[pl.W,pl.H],compress:true});await pdfFonts(doc);
host.style.cssText='position:fixed;left:-99999px;top:0';document.body.append(host);
for(let s=0,k=Math.ceil(tot/pl.n);s<k;s++){if(s)doc.addPage([pl.W,pl.H],o);const q=Math.min(pl.n,tot-s*pl.n);
for(let i=0;i<q;i++){const X=pl.m+(i%pl.c)*(pl.iw+pl.g),Y=pl.m+Math.floor(i/pl.c)*(pl.ih+pl.g);host.innerHTML=cellSvg(pl);await doc.svg(host.firstChild,{x:X,y:Y,width:pl.iw,height:pl.ih});if(a4&&opts?.cm)pmarks(doc,X,Y,pl);if(a4&&opts?.cut)pcut(doc,X,Y,pl)}}
doc.save(a4?'marca-paginas-A4.pdf':'marca-paginas.pdf');toast('PDF vetorial gerado')}catch(e){console.error(e);toast('PDF direto falhou (conecte-se uma vez para baixar as bibliotecas); use Imprimir')}finally{S.els=orig;S.bi=bi0;host.remove()}}

