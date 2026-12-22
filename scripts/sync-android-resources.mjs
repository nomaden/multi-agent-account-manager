import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
const NAVY=[11,31,74,255], YELLOW=[255,201,40,255], WHITE=[255,255,255,255], CLEAR=[0,0,0,0];
const inRR=(x,y,x0,y0,x1,y1,r)=>{const cx=Math.max(x0+r,Math.min(x,x1-r)),cy=Math.max(y0+r,Math.min(y,y1-r));return (x-cx)**2+(y-cy)**2<=r*r&&x>=x0&&x<=x1&&y>=y0&&y<=y1};
const inC=(x,y,cx,cy,r)=>(x-cx)**2+(y-cy)**2<=r*r;
const inPoly=(x,y,p)=>{let ins=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[xi,yi]=p[i],[xj,yj]=p[j];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))ins=!ins}return ins};
function pixel(x,y,mode){
  // x,y in 512 design space
  let c=CLEAR;
  if(mode!=="fg"){
    const bg = mode==="round" ? inC(x,y,256,256,256) : inRR(x,y,0,0,512,512,112);
    if(bg)c=NAVY; else return CLEAR;
  }
  // chat bubble tail + body
  if(inPoly(x,y,[[168,368],[168,448],[252,380]]))c=WHITE;
  if(inRR(x,y,96,196,416,392,56))c=WHITE;
  // crown overlapping top of bubble
  const crown=[[140,222],[124,104],[206,168],[256,76],[306,168],[388,104],[372,222]];
  if(inPoly(x,y,crown))c=YELLOW;
  for(const[cx,cy]of[[124,96],[256,66],[388,96]]) if(inC(x,y,cx,cy,24))c=YELLOW;
  if(inRR(x,y,140,210,372,238,14))c=YELLOW;
  // dots
  for(const cx of[176,256,336]) if(inC(x,y,cx,302,27))c=NAVY;
  return c;
}
const crcTable=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=b=>{let c=0xffffffff;for(const v of b)c=crcTable[(c^v)&255]^(c>>>8);return (c^0xffffffff)>>>0};
function chunk(type,data){const len=Buffer.alloc(4);len.writeUInt32BE(data.length);const td=Buffer.concat([Buffer.from(type),data]);const crc=Buffer.alloc(4);crc.writeUInt32BE(crc32(td));return Buffer.concat([len,td,crc])}
function iconPng(size,mode){
  const SS=4, raw=Buffer.alloc(size*(1+size*4));
  const scale=mode==="fg"?0.72:0.94, off=(512-512*scale)/2;
  for(let j=0;j<size;j++){raw[j*(1+size*4)]=0;
    for(let i=0;i<size;i++){let r=0,g=0,b=0,a=0;
      for(let sy=0;sy<SS;sy++)for(let sx=0;sx<SS;sx++){
        const dx=((i+(sx+0.5)/SS)/size*512-off)/scale, dy=((j+(sy+0.5)/SS)/size*512-off)/scale;
        const c=(dx<0||dy<0||dx>512||dy>512)?CLEAR:pixel(dx,dy,mode);
        r+=c[0]*c[3]/255;g+=c[1]*c[3]/255;b+=c[2]*c[3]/255;a+=c[3];
      }
      const n=SS*SS, A=a/n, o=j*(1+size*4)+1+i*4;
      raw[o]=A?Math.round(r/n*255/A):0;raw[o+1]=A?Math.round(g/n*255/A):0;raw[o+2]=A?Math.round(b/n*255/A):0;raw[o+3]=Math.round(A);
    }}
  const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(size,0);ihdr.writeUInt32BE(size,4);ihdr[8]=8;ihdr[9]=6;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",ihdr),chunk("IDAT",deflateSync(raw,{level:9})),chunk("IEND",Buffer.alloc(0))]);
}

const source = new URL("../src-tauri/icons/android/", import.meta.url);
const destination = new URL("../src-tauri/gen/android/app/src/main/res/", import.meta.url);

// Plengerz: nama launcher semua bahasa sama.
const appLabel = "Plengerz";

cpSync(source, destination, { recursive: true });

// Icon Plengerz (mahkota kuning + balon chat putih di navy) digenerate
// saat build untuk semua densitas Android, menimpa PNG lama dari upstream.
const densities = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
for (const [density, size] of Object.entries(densities)) {
  const dir = new URL(`mipmap-${density}/`, destination);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL("ic_launcher.png", dir), iconPng(size, "full"));
  writeFileSync(new URL("ic_launcher_round.png", dir), iconPng(size, "round"));
  writeFileSync(new URL("ic_launcher_foreground.png", dir), iconPng(Math.round(size * 2.25), "fg"));
}
const anydpi = new URL("mipmap-anydpi-v26/", destination);
mkdirSync(anydpi, { recursive: true });
const adaptive = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
  <background android:drawable="@color/ic_launcher_background"/>
</adaptive-icon>
`;
writeFileSync(new URL("ic_launcher.xml", anydpi), adaptive);
writeFileSync(new URL("ic_launcher_round.xml", anydpi), adaptive);
const valuesDir = new URL("values/", destination);
mkdirSync(valuesDir, { recursive: true });
writeFileSync(
  new URL("ic_launcher_background.xml", valuesDir),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n  <color name="ic_launcher_background">#0B1F4A</color>\n</resources>\n`,
);

const stringsPath = new URL("values/strings.xml", destination);
const strings = readFileSync(stringsPath, "utf8");
const replaceLabels = (xml, label) =>
  xml.replace(
    /(<string name="(?:app_name|main_activity_title)">)[^<]*(<\/string>)/g,
    (_match, openingTag, closingTag) => `${openingTag}"${label}"${closingTag}`,
  );

const defaultStrings = replaceLabels(strings, appLabel);
if (defaultStrings !== strings) {
  writeFileSync(stringsPath, defaultStrings);
}

const zhDir = new URL("values-zh/", destination);
mkdirSync(zhDir, { recursive: true });
writeFileSync(new URL("strings.xml", zhDir), replaceLabels(strings, appLabel));
