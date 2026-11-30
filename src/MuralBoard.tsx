import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Chessboard } from 'react-chessboard';
import { ArrowLeft, RotateCcw, RotateCw, Trash2, Undo2, Redo2, ArrowUpRight } from 'lucide-react';

type Piece = 'wK'|'wQ'|'wR'|'wB'|'wN'|'wP'|'bK'|'bQ'|'bR'|'bB'|'bN'|'bP';
type Position = Record<string, Piece>;
type Color = 'red'|'yellow'|'blue'|'green';
type Tool = {kind:'move'}|{kind:'piece';piece:Piece}|{kind:'mark';mark:'cross'|'dot'}|{kind:'arrow'|'color';color:Color};
type Arrow = {from:string;to:string;color:Color};
const files='abcdefgh';
const palette:Record<Color,string>={red:'#dc2626',yellow:'#eab308',blue:'#2563eb',green:'#16a34a'};
const names:Record<Color,string>={red:'Rojo',yellow:'Amarillo',blue:'Azul',green:'Verde'};
const types=['K','Q','R','B','N','P'] as const;
const pieceNames={K:'Rey',Q:'Dama',R:'Torre',B:'Alfil',N:'Caballo',P:'Peón'};
const initialPosition=():Position=>{
  const result:Position={}; const back='RNBQKBNR';
  for(let i=0;i<8;i++){const f=files[i];result[f+'1']=('w'+back[i]) as Piece;result[f+'2']='wP';result[f+'7']='bP';result[f+'8']=('b'+back[i]) as Piece;}
  return result;
};
type Snapshot={position:Position;marks:Record<string,'cross'|'dot'>;colors:Record<string,Color>;arrows:Arrow[];flipped:boolean};
const empty=():Snapshot=>({position:{},marks:{},colors:{},arrows:[],flipped:false});
export default function MuralBoard({onExit}:{onExit:()=>void}){
  const [history,setHistory]=useState<{items:Snapshot[];index:number}>(()=>({items:[empty()],index:0}));
  const current=history.items[history.index];
  const {position,marks,colors,arrows,flipped}=current;
  const commit=(change:(s:Snapshot)=>Snapshot)=>setHistory(h=>{const next=change(h.items[h.index]);return {items:[...h.items.slice(0,h.index+1),next],index:h.index+1};});
  const center=(s:string)=>{const x=(files.indexOf(s[0])+.5)*100,y=(8.5-Number(s[1]))*100;return flipped?{x:800-x,y:800-y}:{x,y};};
  const [arrowColor,setArrowColor]=useState<Color>('red');
  const [squareColor,setSquareColor]=useState<Color>('green');
  const [picker,setPicker]=useState<'arrow'|'color'|null>(null);
  const hold=useRef<ReturnType<typeof setTimeout>|null>(null);
  const held=useRef(false);
  const cancelHold=()=>{if(hold.current!==null){clearTimeout(hold.current);hold.current=null;}};
  useEffect(()=>()=>{if(hold.current!==null)clearTimeout(hold.current);},[]);
  const [tool,setTool]=useState<Tool>({kind:'move'});
  const [source,setSource]=useState<string|null>(null);
  const ref=useRef<HTMLDivElement>(null);
  const [width,setWidth]=useState(560);
  useEffect(()=>{const el=ref.current;if(!el)return;const resize=()=>setWidth(Math.max(1,Math.floor(el.clientWidth)));resize();const observer=new ResizeObserver(resize);observer.observe(el);return()=>observer.disconnect();},[]);
  const choose=(next:Tool)=>{setTool(next);setSource(null);setPicker(null);};
  const navigate=(delta:number)=>{setHistory(h=>({...h,index:Math.max(0,Math.min(h.items.length-1,h.index+delta))}));choose({kind:'move'});};
  const click=(sq:string)=>{
    setPicker(null);
    if(tool.kind==='piece'){
      const piece=tool.piece;commit(s=>({...s,position:{...s.position,[sq]:piece}}));choose({kind:'move'});return;
    }
    if(tool.kind==='move'){
      if(source){commit(s=>{const next={...s.position};if(source===sq)delete next[sq];else if(next[source]){next[sq]=next[source];delete next[source];}return {...s,position:next};});setSource(null);}
      else if(position[sq])setSource(sq);
      return;
    }
    if(tool.kind==='mark'){const mark=tool.mark;commit(s=>{const next={...s.marks};if(next[sq]===mark)delete next[sq];else next[sq]=mark;return {...s,marks:next};});return;}
    if(tool.kind==='color'){const color=tool.color;commit(s=>{const next={...s.colors};if(next[sq]===color)delete next[sq];else next[sq]=color;return {...s,colors:next};});return;}
    if(tool.kind==='arrow'){
      if(!source){setSource(sq);return;}if(source!==sq){const color=tool.color;commit(s=>({...s,arrows:s.arrows.some(a=>a.from===source&&a.to===sq&&a.color===color)?s.arrows.filter(a=>!(a.from===source&&a.to===sq&&a.color===color)):[...s.arrows,{from:source,to:sq,color}]}));}setSource(null);
    }
  };
  const buttonClass=(active:boolean)=>'rounded-lg border px-3 py-2 text-sm font-medium '+(active?'border-emerald-400 bg-emerald-900 text-white':'border-zinc-700 bg-zinc-900 text-zinc-100 hover:border-zinc-400');
  const tray=(side:'w'|'b')=>{
    const cellSize=Math.max(24,Math.min(78,Math.floor(width/8)));
    const cell=(active:boolean)=>'relative flex aspect-square  items-center justify-center p-0.5 transition '+(active?'bg-amber-200 ring-2 ring-inset ring-amber-600':'hover:bg-white/40');
    return <aside className="flex flex-col items-center gap-1">
      <h2 className="text-sm font-bold">{side==='w'?'Blancas':'Negras'}</h2>
      <div className="flex flex-col overflow-hidden rounded-xl border border-zinc-400 bg-gradient-to-r from-[#b5b5b5] via-[#d2d2d2] to-[#b5b5b5] shadow-inner">

        {types.map(t=>{const p=(side+t) as Piece;const active=tool.kind==='piece'&&tool.piece===p;return <button type="button" key={p} title={pieceNames[t]} aria-label={pieceNames[t]+' '+(side==='w'?'blanco':'negro')} aria-pressed={active} onClick={()=>choose({kind:'piece',piece:p})} style={{width:cellSize,height:cellSize}} className={cell(active)}>
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true"><div className="relative h-full w-full overflow-hidden"><div style={{width:"800%",height:"800%",position:"absolute",top:0,left:0}}><Chessboard id={'mural-palette-'+p} position={{a8:p}} boardWidth={cellSize*8} boardOrientation="white" arePiecesDraggable={false} showBoardNotation={false} customDarkSquareStyle={{backgroundColor:'transparent'}} customLightSquareStyle={{backgroundColor:'transparent'}} customBoardStyle={{backgroundColor:'transparent'}} /></div></div></div>
        </button>;})}

      </div>
    </aside>;
  };
  const colorTool=(kind:'arrow'|'color')=>{
    const color=kind==='arrow'?arrowColor:squareColor;
    const active=tool.kind===kind;
    const open=()=>{setPicker(kind);setSource(null);setTool({kind,color});};
    return <div className="relative">
      <button type="button" aria-label={kind==='arrow'?'Flecha: '+names[color]:'Casilla: '+names[color]} title="Doble clic o mantener pulsado para cambiar color" aria-pressed={active}
        onPointerDown={()=>{cancelHold();held.current=false;hold.current=setTimeout(()=>{held.current=true;open();},500);}}
        onPointerUp={cancelHold} onPointerCancel={cancelHold} onPointerLeave={cancelHold}
        onContextMenu={e=>{e.preventDefault();cancelHold();held.current=true;open();}}
        onDoubleClick={e=>{e.preventDefault();open();}}
        onClick={()=>{if(held.current){held.current=false;return;}choose(active?{kind:'move'}:{kind,color});}}
        className={buttonClass(active)+' flex h-11 w-11 items-center justify-center p-0 touch-manipulation select-none'}>
        {kind==='arrow'?<ArrowUpRight size={29} strokeWidth={3} style={{color:palette[color]}}/>:<span className="h-7 w-7 rounded-sm" style={{backgroundColor:palette[color]}}/>}
      </button>
      {picker===kind&&<div className="absolute left-full top-0 z-30 ml-1 flex gap-1 rounded-lg border border-zinc-500 bg-zinc-800 p-2 shadow-xl" role="group" aria-label="Elegir color">
        {(kind==='arrow'?['red','yellow','blue']:['red','yellow','blue','green']).map(value=>{const c=value as Color;return <button key={c} type="button" title={names[c]} aria-label={names[c]} className="h-9 w-9 rounded border border-white/60" style={{backgroundColor:palette[c]}} onClick={()=>{if(kind==='arrow')setArrowColor(c);else setSquareColor(c);choose({kind,color:c});}}/>;})}
      </div>}
    </div>;
  };
  const styles:Record<string,CSSProperties>={};
  Object.entries(colors).forEach(([sq,c])=>{styles[sq]={backgroundColor:palette[c]+'99'};});
  if(source)styles[source]={...styles[source],boxShadow:'inset 0 0 0 5px #fff'};
  return <div className="min-h-screen bg-zinc-950 text-zinc-100">
    <header className="flex items-center justify-between gap-3 border-b border-zinc-800 px-4 py-2"><h1 className="text-xl font-bold">Tablero mural virtual</h1><button type="button" className={buttonClass(false)} onClick={onExit}><ArrowLeft size={16} className="inline"/> Inicio</button></header>
    <main className="mx-auto max-w-[1050px] px-2 py-4 sm:px-5">
      <div className="flex items-center justify-center gap-1 sm:gap-2">
        <div className="flex shrink-0 items-center gap-1">
          <div className="flex flex-col gap-1">
            <button type="button" title="Cruz roja" aria-label="Cruz roja" className={buttonClass(tool.kind==='mark'&&tool.mark==='cross')+' flex h-11 w-11 items-center justify-center p-0'} onClick={()=>choose(tool.kind==='mark'&&tool.mark==='cross'?{kind:'move'}:{kind:'mark',mark:'cross'})}><span className="flex h-7 w-7 items-center justify-center rounded-full bg-red-600 text-xl font-bold text-white">×</span></button>
            <button type="button" title="Punto verde" aria-label="Punto verde" className={buttonClass(tool.kind==='mark'&&tool.mark==='dot')+' flex h-11 w-11 items-center justify-center p-0'} onClick={()=>choose(tool.kind==='mark'&&tool.mark==='dot'?{kind:'move'}:{kind:'mark',mark:'dot'})}><span className="h-7 w-7 rounded-full bg-green-500"/></button>
            {colorTool('arrow')}{colorTool('color')}
          </div>{tray('w')}
        </div>
        <div ref={ref} className="relative min-w-0 w-full max-w-[min(70vh,760px)]">
          <Chessboard position={position} boardOrientation={flipped?"black":"white"} boardWidth={width} arePiecesDraggable={false} onSquareClick={click} customSquareStyles={styles} customDarkSquareStyle={{backgroundColor:'#bc8c64'}} customLightSquareStyle={{backgroundColor:'#f1ddb0'}}/>
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 800 800" aria-hidden="true">
            <defs>{(['red','yellow','blue'] as Color[]).map(c=><marker key={c} id={'mural-'+c} viewBox="0 0 24 24" markerWidth="2.5" markerHeight="2.5" refX="20" refY="12" orient="auto" markerUnits="strokeWidth"><path d="M2 2 L22 12 L2 22 Z" fill={palette[c]}/></marker>)}</defs>
            {arrows.map(a=>{const p=center(a.from),q=center(a.to);return <line key={a.from+a.to+a.color} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={palette[a.color]} strokeWidth="13" strokeLinecap="round" markerEnd={'url(#mural-'+a.color+')'}/>;})}
            {Object.entries(marks).map(([sq,m])=>{const p=center(sq);return <g key={sq}><circle cx={p.x} cy={p.y} r="23" fill={m==='cross'?palette.red:palette.green} stroke="white" strokeWidth="3"/>{m==='cross'&&<path d={'M'+(p.x-10)+' '+(p.y-10)+' l20 20 m0 -20 l-20 20'} stroke="white" strokeWidth="5" strokeLinecap="round"/>}</g>;})}
          </svg>
        </div>
        {tray('b')}
      </div>
      <div className="mt-2 flex items-center justify-center gap-3">
        <button type="button" title="Deshacer" aria-label="Deshacer" disabled={history.index===0} className={buttonClass(false)+' disabled:opacity-30'} onClick={()=>navigate(-1)}><Undo2 size={25}/></button>
        <button type="button" title="Rehacer" aria-label="Rehacer" disabled={history.index===history.items.length-1} className={buttonClass(false)+' disabled:opacity-30'} onClick={()=>navigate(1)}><Redo2 size={25}/></button>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        <button type="button" className={buttonClass(false)} onClick={()=>{commit(()=>({...empty(),position:initialPosition()}));choose({kind:'move'});}}><RotateCcw size={17} className="mr-1 inline"/> Posición inicial</button>
        <button type="button" className={buttonClass(false)} onClick={()=>{commit(s=>({...empty(),flipped:s.flipped}));choose({kind:'move'});}}><Trash2 size={17} className="mr-1 inline"/> Limpiar tablero</button>
        <button type="button" className={buttonClass(false)} onClick={()=>{commit(s=>({...s,flipped:!s.flipped}));choose({kind:'move'});}}><RotateCw size={17} className="mr-1 inline"/> Girar tablero</button>
      </div>
      <p className="mt-3 text-center text-sm text-zinc-400" aria-live="polite">{tool.kind==='move'?(source?'Pulsa otra casilla para mover o la misma para quitar.':'Pulsa una pieza para seleccionarla.') : tool.kind==='piece'?'Pulsa una casilla para colocar la pieza.':tool.kind==='arrow'?(source?'Pulsa el destino de la flecha.':'Pulsa el origen y el destino. Repite para quitar.'):'Pulsa una casilla para marcarla. Repite para quitar.'}</p>
    </main>
  </div>;
}
