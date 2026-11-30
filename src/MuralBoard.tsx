import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Chessboard } from 'react-chessboard';
import { ArrowLeft, Hand, Eraser } from 'lucide-react';

type Piece = 'wK'|'wQ'|'wR'|'wB'|'wN'|'wP'|'bK'|'bQ'|'bR'|'bB'|'bN'|'bP';
type Position = Record<string, Piece>;
type Color = 'red'|'yellow'|'blue'|'green';
type Tool = {kind:'erase'}|{kind:'move'}|{kind:'piece';piece:Piece}|{kind:'mark';mark:'cross'|'dot'}|{kind:'arrow'|'color';color:Color};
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
const center=(s:string)=>({x:(files.indexOf(s[0])+.5)*100,y:(8.5-Number(s[1]))*100});
export default function MuralBoard({onExit}:{onExit:()=>void}){
  const [position,setPosition]=useState<Position>({});
  const [marks,setMarks]=useState<Record<string,'cross'|'dot'>>({});
  const [colors,setColors]=useState<Record<string,Color>>({});
  const [arrows,setArrows]=useState<Arrow[]>([]);
  const [tool,setTool]=useState<Tool>({kind:'move'});
  const [source,setSource]=useState<string|null>(null);
  const ref=useRef<HTMLDivElement>(null);
  const [width,setWidth]=useState(560);
  useEffect(()=>{const el=ref.current;if(!el)return;const resize=()=>setWidth(Math.max(1,Math.floor(el.clientWidth)));resize();const observer=new ResizeObserver(resize);observer.observe(el);return()=>observer.disconnect();},[]);
  const choose=(next:Tool)=>{setTool(next);setSource(null);};
  const click=(sq:string)=>{
    if(tool.kind==='erase'){setPosition(old=>{const next={...old};delete next[sq];return next;});return;}
    if(tool.kind==='piece'){
      const piece=tool.piece;setPosition(old=>{const next={...old};next[sq]=piece;return next;});choose({kind:'move'});return;
    }
    if(tool.kind==='move'){
      if(source){setPosition(old=>{const next={...old};if(source===sq)delete next[sq];else if(next[source]){next[sq]=next[source];delete next[source];}return next;});setSource(null);}
      else if(position[sq])setSource(sq);
      return;
    }
    if(tool.kind==='mark'){const mark=tool.mark;setMarks(old=>{const next={...old};if(next[sq]===mark)delete next[sq];else next[sq]=mark;return next;});return;}
    if(tool.kind==='color'){const color=tool.color;setColors(old=>{const next={...old};if(next[sq]===color)delete next[sq];else next[sq]=color;return next;});return;}
    if(tool.kind==='arrow'){
      if(!source){setSource(sq);return;}if(source!==sq){const color=tool.color;setArrows(old=>old.some(a=>a.from===source&&a.to===sq&&a.color===color)?old.filter(a=>!(a.from===source&&a.to===sq&&a.color===color)):[...old,{from:source,to:sq,color}]);}setSource(null);
    }
  };
  const buttonClass=(active:boolean)=>'rounded-lg border px-3 py-2 text-sm font-medium '+(active?'border-emerald-400 bg-emerald-900 text-white':'border-zinc-700 bg-zinc-900 text-zinc-100 hover:border-zinc-400');
  const tray=(side:'w'|'b')=>{
    const cellSize=Math.max(24,Math.min(78,Math.floor(width/8)));
    const cell=(active:boolean)=>'relative flex aspect-square  items-center justify-center p-0.5 transition '+(active?'bg-amber-200 ring-2 ring-inset ring-amber-600':'hover:bg-white/40');
    return <aside className="flex flex-col items-center gap-1">
      <h2 className="text-sm font-bold">{side==='w'?'Blancas':'Negras'}</h2>
      <div className="flex flex-col overflow-hidden rounded-xl border border-zinc-400 bg-gradient-to-r from-[#b5b5b5] via-[#d2d2d2] to-[#b5b5b5] shadow-inner">
        <button type="button" title="Mover piezas" aria-label="Mover piezas" aria-pressed={tool.kind==='move'} onClick={()=>choose({kind:'move'})} style={{width:cellSize,height:cellSize}} className={cell(tool.kind==='move')}><Hand className="h-3/5 w-3/5 text-black" strokeWidth={2}/></button>
        {types.map(t=>{const p=(side+t) as Piece;const active=tool.kind==='piece'&&tool.piece===p;return <button type="button" key={p} title={pieceNames[t]} aria-label={pieceNames[t]+' '+(side==='w'?'blanco':'negro')} aria-pressed={active} onClick={()=>choose({kind:'piece',piece:p})} style={{width:cellSize,height:cellSize}} className={cell(active)}>
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true"><div className="relative h-full w-full overflow-hidden"><div style={{width:"800%",height:"800%",position:"absolute",top:0,left:0}}><Chessboard id={'mural-palette-'+p} position={{a8:p}} boardWidth={cellSize*8} boardOrientation="white" arePiecesDraggable={false} showBoardNotation={false} customDarkSquareStyle={{backgroundColor:'transparent'}} customLightSquareStyle={{backgroundColor:'transparent'}} customBoardStyle={{backgroundColor:'transparent'}} /></div></div></div>
        </button>;})}
        <button type="button" title="Quitar pieza" aria-label="Quitar pieza" aria-pressed={tool.kind==='erase'} onClick={()=>choose({kind:'erase'})} style={{width:cellSize,height:cellSize}} className={cell(tool.kind==='erase')+' bg-red-400/80 hover:bg-red-400'}><Eraser className="h-3/5 w-3/5 text-black" strokeWidth={2}/></button>
      </div>
    </aside>;
  };
  const styles:Record<string,CSSProperties>={};
  Object.entries(colors).forEach(([sq,c])=>{styles[sq]={backgroundColor:palette[c]+'99'};});
  if(source)styles[source]={...styles[source],boxShadow:'inset 0 0 0 5px #fff'};
  return <div className="min-h-screen bg-zinc-950 text-zinc-100">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 px-4 py-3"><h1 className="text-xl font-bold">Tablero mural virtual</h1><div className="flex gap-2"><button type="button" className={buttonClass(false)} onClick={()=>{setPosition(initialPosition());setMarks({});setColors({});setArrows([]);choose({kind:'move'});}}>Posición inicial</button><button type="button" className={buttonClass(false)} onClick={onExit}><ArrowLeft size={16} className="inline"/> Inicio</button></div></header>
    <main className="mx-auto max-w-[1050px] px-2 py-4 sm:px-5">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 sm:gap-4">
        {tray('w')}
        <div ref={ref} className="relative mx-auto w-full max-w-[min(74vh,760px)]">
          <Chessboard position={position} boardOrientation="white" boardWidth={width} arePiecesDraggable={false} onSquareClick={click} customSquareStyles={styles} customDarkSquareStyle={{backgroundColor:'#bc8c64'}} customLightSquareStyle={{backgroundColor:'#f1ddb0'}}/>
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 800 800" aria-hidden="true">
            <defs>{(['red','yellow','blue'] as Color[]).map(c=><marker key={c} id={'mural-'+c} viewBox="0 0 24 24" markerWidth="2.5" markerHeight="2.5" refX="20" refY="12" orient="auto" markerUnits="strokeWidth"><path d="M2 2 L22 12 L2 22 Z" fill={palette[c]}/></marker>)}</defs>
            {arrows.map(a=>{const p=center(a.from),q=center(a.to);return <line key={a.from+a.to+a.color} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={palette[a.color]} strokeWidth="13" strokeLinecap="round" markerEnd={'url(#mural-'+a.color+')'}/>;})}
            {Object.entries(marks).map(([sq,m])=>{const p=center(sq);return <g key={sq}><circle cx={p.x} cy={p.y} r="23" fill={m==='cross'?palette.red:palette.green} stroke="white" strokeWidth="3"/>{m==='cross'&&<path d={'M'+(p.x-10)+' '+(p.y-10)+' l20 20 m0 -20 l-20 20'} stroke="white" strokeWidth="5" strokeLinecap="round"/>}</g>;})}
          </svg>
        </div>
        {tray('b')}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <button type="button" className={buttonClass(tool.kind==='move')} onClick={()=>choose({kind:'move'})}>Mover / quitar</button>
        <button type="button" className={buttonClass(tool.kind==='mark'&&tool.mark==='cross')} onClick={()=>choose({kind:'mark',mark:'cross'})}><span className="mr-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-red-600 font-bold text-white">×</span> Cruz</button>
        <button type="button" className={buttonClass(tool.kind==='mark'&&tool.mark==='dot')} onClick={()=>choose({kind:'mark',mark:'dot'})}><span className="mr-1 inline-block h-5 w-5 rounded-full bg-green-500 align-middle"/> Punto</button>
        <div className="flex items-center gap-1"><span className="text-xs text-zinc-400">Flechas</span>{(['red','yellow','blue'] as Color[]).map(c=><button type="button" key={c} aria-label={'Flecha '+names[c]} className={buttonClass(tool.kind==='arrow'&&tool.color===c)} onClick={()=>choose({kind:'arrow',color:c})}><span style={{color:palette[c]}} className="text-2xl font-bold">➜</span></button>)}</div>
        <div className="flex items-center gap-1"><span className="text-xs text-zinc-400">Casillas</span>{(['red','yellow','blue','green'] as Color[]).map(c=><button type="button" key={c} aria-label={'Colorear '+names[c]} className={buttonClass(tool.kind==='color'&&tool.color===c)} onClick={()=>choose({kind:'color',color:c})}><span className="block h-6 w-6 rounded" style={{backgroundColor:palette[c]}}/></button>)}</div>
      </div>
      <p className="mt-3 text-center text-sm text-zinc-400" aria-live="polite">{tool.kind==='move'?(source?'Pulsa otra casilla para mover o la misma para quitar.':'Pulsa una pieza para seleccionarla.') : tool.kind==='erase'?'Pulsa una pieza para quitarla.':tool.kind==='piece'?'Pulsa una casilla para colocar la pieza.':tool.kind==='arrow'?(source?'Pulsa el destino de la flecha.':'Pulsa el origen y el destino. Repite para quitar.'):'Pulsa una casilla para marcarla. Repite para quitar.'}</p>
    </main>
  </div>;
}
