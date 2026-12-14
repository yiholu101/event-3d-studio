import {extraPics} from './catalog.js'
const paths={
 folder:'M2 6q0-2 2-2h5l2 3h9q2 0 2 2v9q0 2-2 2H4q-2 0-2-2z M2 10h20',
 undo:'M9 5 3 11l6 6M3 11h11q7 0 7 8',redo:'M15 5l6 6-6 6m6-6H10q-7 0-7 8',
 save:'M3 3h14l4 4v14H3z M7 3v6h9V3M7 21v-8h10v8',quote:'M5 2h14v20l-4-2-3 2-3-2-4 2z M9 7h6m-6 5h6m-6 4h3',
 export:'M5 11H3v10h18V11h-2 M12 3v12M8 7l4-4 4 4',
 full:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
 props:'M3 6h6m4 0h8M9 3v6m-6 9h11m4 0h3m-7-3v6M3 12h13m3 0h2m-5-3v6',
 items:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 17.5h7m-3.5-3.5v7',
 survey:'M3 3h18v18H3z M3 10h10V3m0 13v5m4-11h4',
 seating:'M6 11V4q0-2 2-2h8q2 0 2 2v7M4 13h16v4H4zM6 17v5m12-5v5',
 photo:'M2 6h5l2-3h6l2 3h5v14H2z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
 unlock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0M12 14v3',
 check:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6',
 warn:'M12 2 1 21h22zM12 9v5m0 3v.2',
 close:'M6 6l12 12M6 18 18 6',copy:'M9 9h12v12H9zM5 15H3V3h12v2',
 rotate:'M4 8a9 9 0 1 1 1 10M4 3v6h6',trash:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7m4-7v7',
 add:'M12 4v16M4 12h16',file:'M5 2h9l5 5v15H5z M13 2v6h6M8 13h8M8 17h6'
}
export const icon=(k,w=18)=>'<svg class="ico" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
const pic={
 pillar:'M20 7h17v33H20z M32 7v33',column:'M20 8c0-5 18-5 18 0v29c0 5-18 5-18 0zM20 8c0 5 18 5 18 0',
 exitLight:'M11 14h36v18H11z M18 23h9m-4-4 4 4-4 4 M34 28V18h7v10',
 extinguisher:'M22 39V19a7 7 0 1 1 14 0v20zM29 12V7l8-2M29 7h-5q-8 0-8 12v4 M22 21h14v10H22z',
 exit:'M13 39V6h31v33h-6V12H19v27z M23 26h11m-4-4 4 4-4 4',
 noGo:'M6 30 29 16l23 14-23 12z M15 34l18-14M23 38l18-14M32 39l15-11',
 wall:'M8 36V12l38-7v25zM46 5l5 4v25l-5-4',
 fixed:'M11 13h36v24H11zM18 13v24M25 23h14',
 stage:'M4 26 21 14l33 5-16 14zM4 26v7l34 6v-6M38 39l16-13v-7',
 backdrop:'M5 10h48v25H5zM9 35v4m40-4v4M6 31l17-11 9 9 6-4 14 7M38 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
 steps:'M6 36h46V26h-8v-8h-9v-8H6zM6 18h29M6 26h38',
 chair:'M20 8h19v17H20zM16 26h27v5H16zM18 31v9m22-9v9',
 table:'M5 15h48v7H5zM9 22v16m40-16v16M10 31h38',
 podium:'M15 13h28v5H15zM19 18h20v22H19zM30 13V8l4-3M24 25h10',
 speaker:'M19 5h20v26H19z M29 31v5l-8 5m8-5 8 5M23 20a6 6 0 1 1 12 0 6 6 0 1 1-12 0M27 10h4',
 rollup:'M19 5h20v33H19zM15 38h28v3H15zM19 31l13-10 7 5M23 11h11m-11 4h5',
 banner:'M4 16h50v14H4zM12 21h32m-32 4h20',
 flag:'M17 40V5h25v23H17M11 40h13M17 22l16-10',
 sign:'M29 24v15m-12 0h24M11 9h28l9 8-9 7H11zM20 17h16',
 arch:'M7 39V8h44v31h-8V17H15v22zM23 12h12',
 cutout:'M18 40v-9l-4-2 3-11 7-3a7 7 0 1 1 10 0l7 3 3 11-4 2v9z',
 box:'M9 14 28 5l21 8-19 10zM9 14v18l21 9V23m0 18 19-10V13',
 screen:'M6 9h46v27H6zM10 13h38v19H10zM24 40h10',
 truss:'M4 15h50v16H4zM4 31l8-16 9 16 8-16 8 16 9-16 8 16',
 spotlight:'M16 34l8-21 17 7-9 21zM24 13l-3-8 29 12-9 3M11 19q-7 20 14 21',
 booth:'M6 39V7h46v32h-6V15H12v24zM15 30h23v9H15z',
 plant:'M20 26h18l-3 14H23zM29 26Q9 25 10 11Q21 11 29 26Q17 6 31 4Q40 8 29 26Q40 8 48 14Q44 27 29 26'
}
export function tilePic(k,fixed){
 return '<svg viewBox="0 0 58 46" aria-hidden="true"><ellipse cx="29" cy="40" rx="19" ry="2.5" fill="#daE3E5"/><path stroke="'+(fixed?'#815124':'#246360')+'" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.55" fill="'+(fixed?'#fae0b8':'#b5dfd6')+'" d="'+(pic[k]||extraPics[k]||pic.box)+'"/></svg>'
}
