import type {BookmarkElement, Project} from '../types/project';
import {mk} from './model';

const K = (bg: string, els: BookmarkElement[]): Project => ({w: 50, h: 150, bg, m: {l: 5, r: 5, t: 5, b: 5}, gs: 5, gd: [], bi: null, els});
const X = (t: string, y: number, s: number, c: string, o: Partial<BookmarkElement> = {}): BookmarkElement =>
  mk('text', {name: 'Texto', x: 5, y, w: 40, fs: s, fill: c, al: 'middle', text: t, ...o});

export type AddKind = 'text' | 'rect' | 'ellipse' | 'line' | 'arrow' | 'star';

/** Elementos criados pelos botões "Adicionar". */
export const ADD_DEFAULTS: Record<AddKind, () => BookmarkElement> = {
  text: () => mk('text', {name: 'Texto', w: 40, x: 5, y: 10, fs: 7, fw: 700}),
  rect: () => mk('rect', {name: 'Retângulo', w: 30, h: 20, x: 10, y: 20, fill: '#2563EB'}),
  ellipse: () => mk('ellipse', {name: 'Elipse', w: 25, h: 25, x: 12, y: 30, fill: '#0B7E82'}),
  line: () => mk('line', {name: 'Linha', x: 10, y: 40, w: 30, h: 4, fill: '#162638', sw: 0.8}),
  arrow: () => mk('arrow', {name: 'Seta', x: 10, y: 50, w: 30, h: 4, fill: '#162638', sw: 0.8}),
  star: () => mk('star', {name: 'Estrela', x: 12, y: 60, w: 26, h: 26, fill: '#F2C14E'}),
};

/** Modelos editáveis (todos compostos por elementos). */
export const TPL: Record<string, () => Project> = {'Minimalista':()=>({w:50,h:150,bg:'#F4F7FB',m:{l:5,r:5,t:5,b:5},gs:5,gd:[],bi:null,els:[mk('rect',{name:'Faixa',x:0,y:0,w:50,h:12,fill:'#1D4263'}),mk('text',{name:'Título',x:5,y:60,w:40,fs:9,fw:700,al:'middle',fill:'#162638',text:'Leitura\nem foco'}),mk('rect',{name:'Linha',x:20,y:100,w:10,h:.6,fill:'#2563EB'})]}),
'Geométrico':()=>({w:50,h:150,bg:'#1D4263',m:{l:5,r:5,t:5,b:5},gs:5,gd:[],bi:null,els:[mk('ellipse',{name:'Círculo',x:5,y:10,w:40,h:40,fill:'#0B7E82'}),mk('rect',{name:'Bloco',x:5,y:60,w:40,h:20,fill:'#2563EB',rx:2}),mk('text',{name:'Título',x:5,y:110,w:40,fs:8,fw:700,al:'middle',fill:'#FFFFFF',text:'Bom\nlivro'})]}),
'Literário':()=>({w:50,h:150,bg:'#FFF8E7',m:{l:5,r:5,t:5,b:5},gs:5,gd:[],bi:null,els:[mk('text',{name:'Citação',x:5,y:40,w:40,fs:6,al:'middle',ff:'Lora',fill:'#3B2A1A',text:'Um livro é\num sonho que\nvocê segura\nnas mãos.'}),mk('rect',{name:'Filete',x:5,y:130,w:40,h:.5,fill:'#3B2A1A'})]}),
'Floral':()=>K('#FDF2F4',[mk('ellipse',{name:'Pétala 1',x:10,y:15,w:14,h:26,fill:'#F4A6B8',r:-30}),mk('ellipse',{name:'Pétala 2',x:26,y:15,w:14,h:26,fill:'#F4A6B8',r:30}),mk('ellipse',{name:'Miolo',x:19,y:24,w:12,h:12,fill:'#F2C14E'}),mk('rect',{name:'Haste',x:24.5,y:42,w:1,h:40,fill:'#4F8A5B'}),X('Flores\nda estação',100,7,'#7A2E45',{ff:'Playfair Display',fw:700})]),
'Infantil':()=>K('#FFF4CC',[mk('ellipse',{name:'Sol',x:10,y:10,w:30,h:30,fill:'#FF9F1C'}),mk('ellipse',{name:'Nuvem',x:8,y:55,w:34,h:16,fill:'#8ECAE6'}),X('Hora da\nhistória!',95,9,'#E63946',{ff:'Fredoka',fw:700})]),
'Cristão':()=>K('#F7F3EA',[mk('rect',{name:'Cruz V',x:23,y:15,w:4,h:34,fill:'#1D4263'}),mk('rect',{name:'Cruz H',x:15,y:24,w:20,h:4,fill:'#1D4263'}),X('A Palavra\né lâmpada\npara os meus pés',70,6,'#162638',{ff:'Cormorant Garamond',fw:700}),X('Salmo 119:105',125,4,'#526579')]),
'Educativo':()=>K('#FFFFFF',[mk('rect',{name:'Topo',x:0,y:0,w:50,h:14,fill:'#2563EB'}),X('LEMBRETE',5,5,'#FFFFFF',{ff:'Montserrat',fw:700}),X('Estudar\nhoje vale\nmais amanhã',45,7,'#162638',{ff:'Poppins',fw:700}),mk('rect',{name:'Linha',x:5,y:110,w:40,h:.5,fill:'#0B7E82'})]),
'Elegante':()=>K('#111C28',[mk('rect',{name:'Moldura',x:4,y:4,w:42,h:142,fill:'#111C28',stroke:'#C9A227',sw:.4}),X('Leitura',60,9,'#C9A227',{ff:'Cinzel',fw:700}),mk('rect',{name:'Filete',x:20,y:82,w:10,h:.4,fill:'#C9A227'})]),
'Colorido':()=>K('#FFFFFF',[mk('rect',{name:'Faixa 1',x:0,y:0,w:50,h:30,fill:'#E63946'}),mk('rect',{name:'Faixa 2',x:0,y:30,w:50,h:30,fill:'#F4A261'}),mk('rect',{name:'Faixa 3',x:0,y:60,w:50,h:30,fill:'#2A9D8F'}),mk('rect',{name:'Faixa 4',x:0,y:90,w:50,h:30,fill:'#264653'}),X('Boa leitura',128,6,'#264653',{ff:'Pacifico'})])};
